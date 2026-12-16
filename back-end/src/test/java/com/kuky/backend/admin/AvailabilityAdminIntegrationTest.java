package com.kuky.backend.admin;

import com.jayway.jsonpath.JsonPath;
import com.kuky.backend.AbstractIntegrationTest;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.test.web.servlet.request.RequestPostProcessor;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.web.context.WebApplicationContext;

import java.sql.Date;
import java.sql.Timestamp;
import java.time.DayOfWeek;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.time.temporal.TemporalAdjusters;
import java.util.List;
import java.util.Map;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.authentication;
import static org.springframework.security.test.web.servlet.setup.SecurityMockMvcConfigurers.springSecurity;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/**
 * The teacher's availability editor ({@code /api/v1/admin/availability}): the weekly template
 * seeds only weeks that are not yet materialized, per-date edits replace that date's windows
 * within the editable horizon, and every save reports confirmed bookings that no longer fit.
 * Dates are computed in the teacher's timezone (Europe/Bucharest in the test profile).
 */
class AvailabilityAdminIntegrationTest extends AbstractIntegrationTest {

    private static final ZoneId TEACHER_ZONE = ZoneId.of("Europe/Bucharest");
    private static final String URL = "/api/v1/admin/availability";

    @Autowired
    private WebApplicationContext context;

    @Autowired
    private JdbcTemplate jdbc;

    private MockMvc mvc;
    private RequestPostProcessor admin;
    private String studentEmail;
    private UUID studentId;

    @BeforeEach
    void setUp() {
        mvc = MockMvcBuilders.webAppContextSetup(context).apply(springSecurity()).build();
        admin = authentication(new UsernamePasswordAuthenticationToken(
                "teacher@kuky.es", null, List.of(new SimpleGrantedAuthority("ROLE_ADMIN"))));
        clean();
        studentEmail = "availability-" + UUID.randomUUID() + "@example.com";
        studentId = UUID.randomUUID();
        jdbc.update("INSERT INTO users (id, email, password_hash, status, role, gdpr_consent) "
                + "VALUES (?, ?, 'hash', 'ACTIVE', 'STUDENT', true)", studentId, studentEmail);
    }

    @AfterEach
    void tearDown() {
        clean();
        jdbc.update("DELETE FROM users WHERE id = ?", studentId);
    }

    private void clean() {
        jdbc.update("DELETE FROM bookings");
        jdbc.update("DELETE FROM week_availability");
        jdbc.update("DELETE FROM materialized_weeks");
        jdbc.update("DELETE FROM availability_rules");
    }

    private static LocalDate today() {
        return LocalDate.now(TEACHER_ZONE);
    }

    private static LocalDate horizonStart() {
        return today().with(TemporalAdjusters.previousOrSame(DayOfWeek.MONDAY));
    }

    private static String window(int day, String start, String end) {
        return "{\"dayOfWeek\":" + day + ",\"startTime\":\"" + start + "\",\"endTime\":\"" + end + "\"}";
    }

    private static String dayWindow(String start, String end) {
        return "{\"startTime\":\"" + start + "\",\"endTime\":\"" + end + "\"}";
    }

    private ResultActions putWeekly(String... windows) throws Exception {
        return mvc.perform(put(URL + "/weekly").with(admin).contentType(MediaType.APPLICATION_JSON)
                .content("{\"windows\":[" + String.join(",", windows) + "]}"));
    }

    private ResultActions putDay(LocalDate date, String... windows) throws Exception {
        return mvc.perform(put(URL + "/days/" + date).with(admin).contentType(MediaType.APPLICATION_JSON)
                .content("{\"windows\":[" + String.join(",", windows) + "]}"));
    }

    /** The windows GET reports for one date, as "HH:mm-HH:mm" strings. */
    private List<String> windowsOn(String json, LocalDate date) {
        List<Map<String, String>> windows = JsonPath.read(json, "$.days[?(@.date=='" + date + "')].windows[*]");
        return windows.stream().map(w -> w.get("startTime") + "-" + w.get("endTime")).toList();
    }

    private String getAvailability() throws Exception {
        return mvc.perform(get(URL).with(admin)).andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString();
    }

    private UUID confirmedBooking(LocalDate date, int hour, int minutes) {
        UUID id = UUID.randomUUID();
        Instant start = date.atTime(hour, 0).atZone(TEACHER_ZONE).toInstant();
        jdbc.update("INSERT INTO bookings (id, user_id, slot_start, slot_end, duration_minutes, status) "
                        + "VALUES (?, ?, ?, ?, ?, 'CONFIRMED')",
                id, studentId, Timestamp.from(start), Timestamp.from(start.plusSeconds(minutes * 60L)), minutes);
        return id;
    }

    // --- access ---

    @Test
    void onlyTheTeacherCanReadOrEdit() throws Exception {
        RequestPostProcessor student = authentication(new UsernamePasswordAuthenticationToken(
                studentEmail, null, List.of(new SimpleGrantedAuthority("ROLE_STUDENT"))));
        mvc.perform(get(URL).with(student)).andExpect(status().isForbidden());
        mvc.perform(put(URL + "/weekly").with(student).contentType(MediaType.APPLICATION_JSON)
                .content("{\"windows\":[]}")).andExpect(status().isForbidden());
        mvc.perform(get(URL)).andExpect(status().isUnauthorized());

        Integer rules = jdbc.queryForObject("SELECT COUNT(*) FROM availability_rules", Integer.class);
        assertThat(rules).isZero();
    }

    // --- reading ---

    @Test
    void get_listsFourWeeksFromThisMonday_andMaterializesThem() throws Exception {
        String json = getAvailability();

        List<String> dates = JsonPath.read(json, "$.days[*].date");
        assertThat(dates).hasSize(28);
        assertThat(dates.get(0)).isEqualTo(horizonStart().toString());
        assertThat(dates.get(27)).isEqualTo(horizonStart().plusDays(27).toString());
        List<Object> weekly = JsonPath.read(json, "$.weekly");
        assertThat(weekly).isEmpty();

        Integer weeks = jdbc.queryForObject("SELECT COUNT(*) FROM materialized_weeks", Integer.class);
        assertThat(weeks).isEqualTo(4);
    }

    // --- weekly template ---

    @Test
    void weekly_seedsEveryUnmaterializedWeekOfTheHorizon() throws Exception {
        putWeekly(window(1, "09:00", "12:00"), window(1, "16:00", "18:00"), window(3, "10:00", "11:30"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.weekly.length()").value(3))
                .andExpect(jsonPath("$.weekly[0].id").isNotEmpty())
                .andExpect(jsonPath("$.bookingConflicts.length()").value(0));

        String json = getAvailability();
        for (int week = 0; week < 4; week++) {
            LocalDate monday = horizonStart().plusWeeks(week);
            assertThat(windowsOn(json, monday)).containsExactly("09:00-12:00", "16:00-18:00");
            assertThat(windowsOn(json, monday.plusDays(1))).isEmpty();
            assertThat(windowsOn(json, monday.plusDays(2))).containsExactly("10:00-11:30");
        }
    }

    @Test
    void weekly_editLeavesMaterializedWeeksAlone_andOnlySeedsNewOnes() throws Exception {
        putWeekly(window(1, "09:00", "12:00")).andExpect(status().isOk());

        putWeekly(window(2, "15:00", "17:00"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.weekly.length()").value(1))
                .andExpect(jsonPath("$.weekly[0].dayOfWeek").value(2));

        String json = getAvailability();
        LocalDate monday = horizonStart();
        assertThat(windowsOn(json, monday)).containsExactly("09:00-12:00");
        assertThat(windowsOn(json, monday.plusDays(1))).isEmpty();

        // A week entering the horizon later (no marker yet) is seeded from the current template.
        LocalDate lastWeek = horizonStart().plusWeeks(3);
        jdbc.update("DELETE FROM materialized_weeks WHERE week_start = ?", Date.valueOf(lastWeek));
        jdbc.update("DELETE FROM week_availability WHERE slot_date >= ?", Date.valueOf(lastWeek));
        json = getAvailability();
        assertThat(windowsOn(json, lastWeek)).isEmpty();
        assertThat(windowsOn(json, lastWeek.plusDays(1))).containsExactly("15:00-17:00");
        assertThat(windowsOn(json, monday)).containsExactly("09:00-12:00");
    }

    @Test
    void weekly_rejectsBadWindows_andKeepsTheOldTemplate() throws Exception {
        putWeekly(window(1, "09:00", "12:00")).andExpect(status().isOk());

        putWeekly(window(1, "12:00", "12:00"))
                .andExpect(status().isUnprocessableEntity())
                .andExpect(jsonPath("$.error").value("VALIDATION_ERROR"));
        putWeekly(window(1, "25:00", "26:00"))
                .andExpect(status().isUnprocessableEntity())
                .andExpect(jsonPath("$.error").value("VALIDATION_ERROR"));
        putWeekly(window(8, "09:00", "10:00"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.error").value("VALIDATION_ERROR"));
        mvc.perform(put(URL + "/weekly").with(admin).contentType(MediaType.APPLICATION_JSON).content("{}"))
                .andExpect(status().isBadRequest());

        List<Integer> days = JsonPath.read(getAvailability(), "$.weekly[*].dayOfWeek");
        assertThat(days).containsExactly(1);
    }

    @Test
    void weekly_emptyListClearsTheTemplate() throws Exception {
        putWeekly(window(1, "09:00", "12:00"), window(5, "09:00", "12:00")).andExpect(status().isOk());
        putWeekly().andExpect(status().isOk()).andExpect(jsonPath("$.weekly.length()").value(0));
        Integer rules = jdbc.queryForObject("SELECT COUNT(*) FROM availability_rules", Integer.class);
        assertThat(rules).isZero();
    }

    // --- single dates ---

    @Test
    void day_replacesThatDatesWindowsOnly_inStartOrder() throws Exception {
        putWeekly(window(1, "09:00", "12:00"), window(2, "09:00", "12:00"), window(3, "09:00", "12:00"),
                window(4, "09:00", "12:00"), window(5, "09:00", "12:00"), window(6, "09:00", "12:00"),
                window(7, "09:00", "12:00")).andExpect(status().isOk());
        LocalDate date = today().plusDays(7);

        putDay(date, dayWindow("17:00", "19:00"), dayWindow("08:00", "10:30"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.date").value(date.toString()))
                .andExpect(jsonPath("$.windows.length()").value(2))
                .andExpect(jsonPath("$.windows[0].startTime").value("08:00"))
                .andExpect(jsonPath("$.windows[1].startTime").value("17:00"));

        String json = getAvailability();
        assertThat(windowsOn(json, date)).containsExactly("08:00-10:30", "17:00-19:00");
        assertThat(windowsOn(json, date.minusDays(1))).containsExactly("09:00-12:00");
        assertThat(windowsOn(json, date.plusDays(1))).containsExactly("09:00-12:00");
        List<Object> weekly = JsonPath.read(json, "$.weekly");
        assertThat(weekly).hasSize(7);
    }

    @Test
    void day_emptyListClosesTheDate_andSurvivesATemplateEdit() throws Exception {
        LocalDate date = today().plusDays(7);
        putWeekly(window(date.getDayOfWeek().getValue(), "09:00", "12:00")).andExpect(status().isOk());

        putDay(date).andExpect(status().isOk()).andExpect(jsonPath("$.windows.length()").value(0));
        putWeekly(window(date.getDayOfWeek().getValue(), "10:00", "13:00")).andExpect(status().isOk());

        assertThat(windowsOn(getAvailability(), date)).isEmpty();
    }

    @Test
    void day_outsideTheEditableRange_orInvalid_isRejected() throws Exception {
        String json = getAvailability();
        List<String> dates = JsonPath.read(json, "$.days[*].date");
        LocalDate afterHorizon = LocalDate.parse(dates.get(dates.size() - 1)).plusDays(1);
        LocalDate date = today().plusDays(7);

        putDay(today().minusDays(1), dayWindow("09:00", "10:00"))
                .andExpect(status().isUnprocessableEntity())
                .andExpect(jsonPath("$.error").value("VALIDATION_ERROR"));
        putDay(afterHorizon, dayWindow("09:00", "10:00"))
                .andExpect(status().isUnprocessableEntity())
                .andExpect(jsonPath("$.error").value("VALIDATION_ERROR"));
        putDay(date, dayWindow("11:00", "10:00"))
                .andExpect(status().isUnprocessableEntity())
                .andExpect(jsonPath("$.error").value("VALIDATION_ERROR"));
        putDay(date, dayWindow("9am", "10:00"))
                .andExpect(status().isUnprocessableEntity())
                .andExpect(jsonPath("$.error").value("VALIDATION_ERROR"));

        Integer rows = jdbc.queryForObject("SELECT COUNT(*) FROM week_availability", Integer.class);
        assertThat(rows).isZero();
    }

    @Test
    void day_todayIsStillEditable() throws Exception {
        putDay(today(), dayWindow("20:00", "21:00")).andExpect(status().isOk());
        assertThat(windowsOn(getAvailability(), today())).containsExactly("20:00-21:00");
    }

    // --- booking conflicts ---

    @Test
    void saves_reportConfirmedBookingsThatNoLongerFit() throws Exception {
        LocalDate date = today().plusDays(7);
        putDay(date, dayWindow("09:00", "12:00")).andExpect(status().isOk());
        UUID booking = confirmedBooking(date, 10, 60);

        putDay(date, dayWindow("09:00", "12:00"), dayWindow("15:00", "16:00"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.bookingConflicts.length()").value(0));

        // shrinking the window so the 10:00–11:00 class only half fits makes it a conflict
        putDay(date, dayWindow("10:30", "12:00"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.bookingConflicts.length()").value(1))
                .andExpect(jsonPath("$.bookingConflicts[0].bookingId").value(booking.toString()))
                .andExpect(jsonPath("$.bookingConflicts[0].studentEmail").value(studentEmail));

        // the conflict is reported, never resolved for the teacher: the booking stays confirmed
        String bookingStatus = jdbc.queryForObject("SELECT status FROM bookings WHERE id = ?", String.class, booking);
        assertThat(bookingStatus).isEqualTo("CONFIRMED");

        // a template edit reports it too, and cancelled bookings never count
        putWeekly().andExpect(status().isOk()).andExpect(jsonPath("$.bookingConflicts.length()").value(1));
        jdbc.update("UPDATE bookings SET status = 'CANCELLED' WHERE id = ?", booking);
        putWeekly().andExpect(status().isOk()).andExpect(jsonPath("$.bookingConflicts.length()").value(0));
    }

    @Test
    void conflicts_accountForTheClassLength() throws Exception {
        LocalDate date = today().plusDays(7);
        putDay(date, dayWindow("10:00", "11:00")).andExpect(status().isOk());
        confirmedBooking(date, 10, 90);

        putDay(date, dayWindow("10:00", "11:00"))
                .andExpect(jsonPath("$.bookingConflicts.length()").value(1));
        putDay(date, dayWindow("10:00", "11:00"), dayWindow("11:00", "11:30"))
                .andExpect(jsonPath("$.bookingConflicts.length()").value(0));
    }
}
