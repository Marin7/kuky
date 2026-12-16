package com.kuky.backend.progress;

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
import org.springframework.test.web.servlet.request.RequestPostProcessor;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.web.context.WebApplicationContext;

import java.util.List;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.authentication;
import static org.springframework.security.test.web.servlet.setup.SecurityMockMvcConfigurers.springSecurity;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/** Spec 078: per-account page completions and live course/unit/lesson progress. */
class ProgressIntegrationTest extends AbstractIntegrationTest {

    private static final String COURSE = "a2";

    @Autowired private WebApplicationContext context;
    @Autowired private JdbcTemplate jdbc;

    private MockMvc mvc;
    private RequestPostProcessor admin;
    private RequestPostProcessor learnerA;
    private RequestPostProcessor learnerB;

    @BeforeEach
    void setUp() {
        mvc = MockMvcBuilders.webAppContextSetup(context).apply(springSecurity()).build();
        admin = as("progress-admin@kuky.es", "ROLE_ADMIN");
        learnerA = as("progress-a@kuky.es", "ROLE_USER");
        learnerB = as("progress-b@kuky.es", "ROLE_STUDENT");
        clean();
        for (String email : List.of("progress-a@kuky.es", "progress-b@kuky.es")) {
            jdbc.update("INSERT INTO users (id, email, password_hash, status, role, gdpr_consent) "
                    + "VALUES (gen_random_uuid(), ?, 'hash', 'ACTIVE', 'USER', true)", email);
        }
    }

    @AfterEach
    void cleanUp() {
        clean();
    }

    private void clean() {
        jdbc.update("DELETE FROM lessons"); // cascades to pages, blocks and completions
        jdbc.update("DELETE FROM units");
        jdbc.update("DELETE FROM users WHERE email LIKE 'progress-%@kuky.es'");
    }

    private static RequestPostProcessor as(String email, String role) {
        return authentication(new UsernamePasswordAuthenticationToken(
                email, null, List.of(new SimpleGrantedAuthority(role))));
    }

    private static String body(String title) {
        return "{\"title\":\"" + title + "\",\"description\":\"Descripción\"}";
    }

    private String create(String url, String json) throws Exception {
        String res = mvc.perform(post(url).with(admin).contentType(MediaType.APPLICATION_JSON).content(json))
                .andExpect(status().isCreated()).andReturn().getResponse().getContentAsString();
        return JsonPath.read(res, "$.id");
    }

    private String unit(String title) throws Exception {
        return create("/api/v1/admin/courses/" + COURSE + "/units", body(title));
    }

    private String lesson(String unit, String title) throws Exception {
        return create("/api/v1/admin/units/" + unit + "/lessons", body(title));
    }

    private String page(String lesson, String title) throws Exception {
        return create("/api/v1/admin/lessons/" + lesson + "/pages", body(title));
    }

    private String complete(RequestPostProcessor who, String page) throws Exception {
        publishAll();
        return mvc.perform(put("/api/v1/me/progress/pages/" + page).with(who))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.pageId").value(page))
                .andReturn().getResponse().getContentAsString();
    }

    private int completions() {
        Integer n = jdbc.queryForObject("SELECT count(*) FROM lesson_page_completions", Integer.class);
        return n == null ? 0 : n;
    }

    @Test
    void completingIsIdempotentAndKeepsTheFirstMoment() throws Exception {
        String l = lesson(unit("U"), "L");
        String p = page(l, "P1");
        String first = JsonPath.read(complete(learnerA, p), "$.completedAt");
        String again = JsonPath.read(complete(learnerA, p), "$.completedAt");
        assertEquals(first, again);
        assertEquals(1, completions());
        publishAll();
        mvc.perform(get("/api/v1/me/progress/lessons/" + l).with(learnerA))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.completedPageIds.length()").value(1))
                .andExpect(jsonPath("$.completedPageIds[0]").value(p));
    }

    @Test
    void unknownOrMalformedIdsAre404AndSignedOutIs401() throws Exception {
        publishAll();
        mvc.perform(put("/api/v1/me/progress/pages/00000000-0000-0000-0000-000000000001").with(learnerA))
                .andExpect(status().isNotFound()).andExpect(jsonPath("$.error").value("LESSON_PAGE_NOT_FOUND"));
        publishAll();
        mvc.perform(put("/api/v1/me/progress/pages/not-a-uuid").with(learnerA))
                .andExpect(status().isNotFound()).andExpect(jsonPath("$.error").value("LESSON_PAGE_NOT_FOUND"));
        publishAll();
        mvc.perform(get("/api/v1/me/progress/courses/zz").with(learnerA))
                .andExpect(status().isNotFound()).andExpect(jsonPath("$.error").value("COURSE_NOT_FOUND"));
        publishAll();
        mvc.perform(get("/api/v1/me/progress/units/nope").with(learnerA))
                .andExpect(status().isNotFound()).andExpect(jsonPath("$.error").value("UNIT_NOT_FOUND"));
        publishAll();
        mvc.perform(get("/api/v1/me/progress/lessons/nope").with(learnerA))
                .andExpect(status().isNotFound()).andExpect(jsonPath("$.error").value("LESSON_NOT_FOUND"));
        publishAll();
        mvc.perform(get("/api/v1/me/progress/courses/" + COURSE))
                .andExpect(status().isUnauthorized()).andExpect(jsonPath("$.error").value("UNAUTHENTICATED"));
        publishAll();
        mvc.perform(put("/api/v1/me/progress/pages/00000000-0000-0000-0000-000000000001"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void eachAccountSeesOnlyItsOwnProgress() throws Exception {
        String l = lesson(unit("U"), "L");
        String p1 = page(l, "P1");
        page(l, "P2");
        complete(learnerA, p1);
        publishAll();
        mvc.perform(get("/api/v1/me/progress/lessons/" + l).with(learnerB))
                .andExpect(jsonPath("$.completedPageIds.length()").value(0));
        publishAll();
        mvc.perform(get("/api/v1/me/progress/courses/" + COURSE).with(learnerB))
                .andExpect(jsonPath("$.completedPages").value(0))
                .andExpect(jsonPath("$.totalPages").value(2));
        publishAll();
        mvc.perform(get("/api/v1/me/progress/courses/" + COURSE).with(learnerA))
                .andExpect(jsonPath("$.completedPages").value(1));
    }

    @Test
    void countsFollowTheCurrentContent() throws Exception {
        String u1 = unit("U1");
        String u2 = unit("U2");
        String uEmpty = unit("Vacía");
        String l1 = lesson(u1, "L1");
        String lEmpty = lesson(u1, "Sin páginas");
        String p1 = page(l1, "P1");
        String p2 = page(l1, "P2");
        String l2 = lesson(u2, "L2");
        page(l2, "P3");
        complete(learnerA, p1);
        complete(learnerA, p2);

        publishAll();
        mvc.perform(get("/api/v1/me/progress/courses/" + COURSE).with(learnerA))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.courseId").value(COURSE))
                .andExpect(jsonPath("$.completedPages").value(2))
                .andExpect(jsonPath("$.totalPages").value(3))
                .andExpect(jsonPath("$.units.length()").value(3))
                .andExpect(jsonPath("$.units[0].unitId").value(u1))
                .andExpect(jsonPath("$.units[0].completedPages").value(2))
                .andExpect(jsonPath("$.units[0].totalPages").value(2))
                .andExpect(jsonPath("$.units[1].unitId").value(u2))
                .andExpect(jsonPath("$.units[1].totalPages").value(1))
                .andExpect(jsonPath("$.units[2].unitId").value(uEmpty))
                .andExpect(jsonPath("$.units[2].totalPages").value(0));

        publishAll();
        mvc.perform(get("/api/v1/me/progress/units/" + u1).with(learnerA))
                .andExpect(jsonPath("$.completedPages").value(2))
                .andExpect(jsonPath("$.lessons.length()").value(2))
                .andExpect(jsonPath("$.lessons[0].lessonId").value(l1))
                .andExpect(jsonPath("$.lessons[1].lessonId").value(lEmpty))
                .andExpect(jsonPath("$.lessons[1].totalPages").value(0));

        // A new page raises the total; deleting it lowers it again.
        String extra = page(l1, "P-extra");
        publishAll();
        mvc.perform(get("/api/v1/me/progress/units/" + u1).with(learnerA))
                .andExpect(jsonPath("$.totalPages").value(3));
        mvc.perform(delete("/api/v1/admin/lesson-pages/" + extra).with(admin)).andExpect(status().isNoContent());
        publishAll();
        mvc.perform(get("/api/v1/me/progress/units/" + u1).with(learnerA))
                .andExpect(jsonPath("$.totalPages").value(2));

        // Moving a lesson moves its completions with it.
        mvc.perform(put("/api/v1/admin/lessons/" + l1 + "/unit").with(admin)
                        .contentType(MediaType.APPLICATION_JSON).content("{\"unitId\":\"" + u2 + "\"}"))
                .andExpect(status().isOk());
        publishAll();
        mvc.perform(get("/api/v1/me/progress/courses/" + COURSE).with(learnerA))
                .andExpect(jsonPath("$.units[0].totalPages").value(0))
                .andExpect(jsonPath("$.units[1].completedPages").value(2))
                .andExpect(jsonPath("$.units[1].totalPages").value(3));
    }

    @Test
    void outlineListsTheCourseInReadingOrderWithOwnCompletions() throws Exception {
        String u1 = unit("U1");
        unit("Vacía");
        String u3 = unit("U3");
        String l1 = lesson(u1, "L1");
        lesson(u1, "Sin páginas");
        String p1 = page(l1, "P1");
        String p2 = page(l1, "P2");
        String l3 = lesson(u3, "L3");
        String p3 = page(l3, "P3");
        complete(learnerA, p2);
        page(l3, "Borrador"); // never published: left out

        mvc.perform(get("/api/v1/me/progress/courses/" + COURSE + "/outline").with(learnerA))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.courseId").value(COURSE))
                .andExpect(jsonPath("$.courseName").isNotEmpty())
                .andExpect(jsonPath("$.completedPages").value(1))
                .andExpect(jsonPath("$.totalPages").value(3))
                .andExpect(jsonPath("$.units.length()").value(2))
                .andExpect(jsonPath("$.units[0].unitId").value(u1))
                .andExpect(jsonPath("$.units[0].title").value("U1"))
                .andExpect(jsonPath("$.units[0].completedPages").value(1))
                .andExpect(jsonPath("$.units[0].lessons.length()").value(1))
                .andExpect(jsonPath("$.units[0].lessons[0].lessonId").value(l1))
                .andExpect(jsonPath("$.units[0].lessons[0].kind").value("REGULAR"))
                .andExpect(jsonPath("$.units[0].lessons[0].totalPages").value(2))
                .andExpect(jsonPath("$.units[0].lessons[0].pages[0].pageId").value(p1))
                .andExpect(jsonPath("$.units[0].lessons[0].pages[0].completed").value(false))
                .andExpect(jsonPath("$.units[0].lessons[0].pages[1].pageId").value(p2))
                .andExpect(jsonPath("$.units[0].lessons[0].pages[1].completed").value(true))
                .andExpect(jsonPath("$.units[1].unitId").value(u3))
                .andExpect(jsonPath("$.units[1].lessons[0].pages.length()").value(1))
                .andExpect(jsonPath("$.units[1].lessons[0].pages[0].pageId").value(p3));

        mvc.perform(get("/api/v1/me/progress/courses/" + COURSE + "/outline").with(learnerB))
                .andExpect(jsonPath("$.completedPages").value(0))
                .andExpect(jsonPath("$.units[0].lessons[0].pages[1].completed").value(false));
        mvc.perform(get("/api/v1/me/progress/courses/zz/outline").with(learnerA))
                .andExpect(status().isNotFound()).andExpect(jsonPath("$.error").value("COURSE_NOT_FOUND"));
        mvc.perform(get("/api/v1/me/progress/courses/" + COURSE + "/outline"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void deletingContentOrTheAccountRemovesCompletions() throws Exception {
        String u = unit("U");
        String l1 = lesson(u, "L1");
        String p1 = page(l1, "P1");
        String p2 = page(l1, "P2");
        String l2 = lesson(u, "L2");
        String p3 = page(l2, "P3");
        complete(learnerA, p1);
        complete(learnerA, p2);
        complete(learnerA, p3);
        complete(learnerB, p3);
        assertEquals(4, completions());

        mvc.perform(delete("/api/v1/admin/lesson-pages/" + p1).with(admin)).andExpect(status().isNoContent());
        assertEquals(3, completions());
        mvc.perform(delete("/api/v1/admin/lessons/" + l1).with(admin)).andExpect(status().isNoContent());
        assertEquals(2, completions());
        jdbc.update("DELETE FROM users WHERE email = 'progress-b@kuky.es'");
        assertEquals(1, completions());
    }

    @Test
    void lessonViewNamesTheNextLessonWithPages() throws Exception {
        String u = unit("U");
        String l1 = lesson(u, "L1");
        page(l1, "P1");
        lesson(u, "Vacía");
        String l3 = lesson(u, "L3");
        page(l3, "P1");

        publishAll();
        mvc.perform(get("/api/v1/lessons/" + l1))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.lesson.nextLessonId").value(l3));
        publishAll();
        mvc.perform(get("/api/v1/lessons/" + l3))
                .andExpect(jsonPath("$.lesson.nextLessonId").value(org.hamcrest.Matchers.nullValue()));
    }

    // ---- Spec 079: never-published pages do not exist for learners -------------------------

    @Test
    void draftPagesAreLeftOutOfTotals_andCannotBeCompleted() throws Exception {
        String u = unit("U");
        String l = lesson(u, "L");
        String published = page(l, "Publicada");
        publishAll();
        String draft = page(l, "Borrador"); // created after publishAll: never published
        mvc.perform(get("/api/v1/me/progress/courses/" + COURSE).with(learnerA))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalPages").value(1));
        mvc.perform(get("/api/v1/me/progress/units/" + u).with(learnerA))
                .andExpect(jsonPath("$.lessons[0].totalPages").value(1));
        mvc.perform(put("/api/v1/me/progress/pages/" + draft).with(learnerA))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.error").value("LESSON_PAGE_NOT_FOUND"));
        mvc.perform(put("/api/v1/me/progress/pages/" + published).with(learnerA))
                .andExpect(status().isOk());
        assertEquals(1, completions());
    }

    @Test
    void aCompletionSurvivesRepublishingAndDiscarding() throws Exception {
        String l = lesson(unit("U"), "L");
        String p = page(l, "P1");
        complete(learnerA, p);
        mvc.perform(put("/api/v1/admin/lesson-pages/" + p).with(admin).contentType(MediaType.APPLICATION_JSON)
                        .content(body("P1 nueva"))).andExpect(status().isOk());
        mvc.perform(post("/api/v1/admin/lesson-pages/" + p + "/publish").with(admin)).andExpect(status().isOk());
        mvc.perform(put("/api/v1/admin/lesson-pages/" + p).with(admin).contentType(MediaType.APPLICATION_JSON)
                        .content(body("P1 otra"))).andExpect(status().isOk());
        mvc.perform(post("/api/v1/admin/lesson-pages/" + p + "/discard").with(admin)).andExpect(status().isOk());
        mvc.perform(get("/api/v1/me/progress/lessons/" + l).with(learnerA))
                .andExpect(jsonPath("$.completedPageIds.length()").value(1))
                .andExpect(jsonPath("$.completedPageIds[0]").value(p));
        assertEquals(1, completions());
    }

    // ---- Spec 096: public outline and bulk carry-over of guest progress ---------------------

    @Test
    void publicOutlineIsTheStructureOnly_forEveryone() throws Exception {
        String u1 = unit("U1");
        unit("Vacía");
        String u3 = unit("U3");
        String l1 = lesson(u1, "L1");
        lesson(u1, "Sin páginas");
        String p1 = page(l1, "P1");
        String p2 = page(l1, "P2");
        String l3 = lesson(u3, "L3");
        String p3 = page(l3, "P3");
        complete(learnerA, p2);
        page(l3, "Borrador"); // never published: left out

        for (RequestPostProcessor who : new RequestPostProcessor[] {request -> request, learnerA}) {
            mvc.perform(get("/api/v1/courses/" + COURSE + "/outline").with(who))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.courseId").value(COURSE))
                    .andExpect(jsonPath("$.courseName").isNotEmpty())
                    .andExpect(jsonPath("$.completedPages").doesNotExist())
                    .andExpect(jsonPath("$.totalPages").doesNotExist())
                    .andExpect(jsonPath("$.units.length()").value(2))
                    .andExpect(jsonPath("$.units[0].unitId").value(u1))
                    .andExpect(jsonPath("$.units[0].title").value("U1"))
                    .andExpect(jsonPath("$.units[0].completedPages").doesNotExist())
                    .andExpect(jsonPath("$.units[0].lessons.length()").value(1))
                    .andExpect(jsonPath("$.units[0].lessons[0].lessonId").value(l1))
                    .andExpect(jsonPath("$.units[0].lessons[0].kind").value("REGULAR"))
                    .andExpect(jsonPath("$.units[0].lessons[0].pages.length()").value(2))
                    .andExpect(jsonPath("$.units[0].lessons[0].pages[0].pageId").value(p1))
                    .andExpect(jsonPath("$.units[0].lessons[0].pages[0].title").value("P1"))
                    .andExpect(jsonPath("$.units[0].lessons[0].pages[1].pageId").value(p2))
                    .andExpect(jsonPath("$.units[0].lessons[0].pages[1].completed").doesNotExist())
                    .andExpect(jsonPath("$.units[1].unitId").value(u3))
                    .andExpect(jsonPath("$.units[1].lessons[0].pages.length()").value(1))
                    .andExpect(jsonPath("$.units[1].lessons[0].pages[0].pageId").value(p3));
        }
        mvc.perform(get("/api/v1/courses/zz/outline"))
                .andExpect(status().isNotFound()).andExpect(jsonPath("$.error").value("COURSE_NOT_FOUND"));
        mvc.perform(get("/api/v1/courses/b2/outline"))
                .andExpect(status().isOk()).andExpect(jsonPath("$.units.length()").value(0));
    }

    @Test
    void bulkCompletionAddsOnlyNewPublishedPages_andKeepsTheFirstMoment() throws Exception {
        String l = lesson(unit("U"), "L");
        String p1 = page(l, "P1");
        String p2 = page(l, "P2");
        String p3 = page(l, "P3");
        complete(learnerA, p1); // publishes everything built so far
        String draft = page(l, "Borrador");
        jdbc.update("UPDATE lesson_page_completions SET completed_at = '2026-01-01T00:00:00Z'");

        String json = "{\"pageIds\":[\"" + p1 + "\",\"" + p2 + "\",\"" + p2 + "\",\"" + draft + "\",\""
                + java.util.UUID.randomUUID() + "\",\"not-a-uuid\",\"" + p3 + "\"]}";
        mvc.perform(put("/api/v1/me/progress/pages").with(learnerA)
                        .contentType(MediaType.APPLICATION_JSON).content(json))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.recorded").value(2));
        mvc.perform(put("/api/v1/me/progress/pages").with(learnerA)
                        .contentType(MediaType.APPLICATION_JSON).content(json))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.recorded").value(0));
        mvc.perform(get("/api/v1/me/progress/lessons/" + l).with(learnerA))
                .andExpect(jsonPath("$.completedPageIds.length()").value(3));
        assertEquals(3, completions());
        String first = jdbc.queryForObject("SELECT completed_at::text FROM lesson_page_completions "
                + "WHERE lesson_page_id = ?::uuid", String.class, p1);
        assertEquals(true, first != null && first.startsWith("2026-01-01"));
        mvc.perform(get("/api/v1/me/progress/lessons/" + l).with(learnerB))
                .andExpect(jsonPath("$.completedPageIds.length()").value(0));

        mvc.perform(put("/api/v1/me/progress/pages").with(learnerB)
                        .contentType(MediaType.APPLICATION_JSON).content("{\"pageIds\":[]}"))
                .andExpect(status().isOk()).andExpect(jsonPath("$.recorded").value(0));
        // The single-page endpoint is a different route and still works.
        mvc.perform(put("/api/v1/me/progress/pages/" + p2).with(learnerB)).andExpect(status().isOk());
    }

    @Test
    void bulkCompletionIsRefusedWhenInvalidOrSignedOut() throws Exception {
        StringBuilder many = new StringBuilder("{\"pageIds\":[");
        for (int i = 0; i <= 1000; i++) many.append(i == 0 ? "" : ",").append("\"x").append(i).append('"');
        many.append("]}");
        mvc.perform(put("/api/v1/me/progress/pages").with(learnerA)
                        .contentType(MediaType.APPLICATION_JSON).content(many.toString()))
                .andExpect(status().isBadRequest()).andExpect(jsonPath("$.error").value("VALIDATION_ERROR"));
        mvc.perform(put("/api/v1/me/progress/pages").with(learnerA)
                        .contentType(MediaType.APPLICATION_JSON).content("{}"))
                .andExpect(status().isBadRequest()).andExpect(jsonPath("$.error").value("VALIDATION_ERROR"));
        mvc.perform(put("/api/v1/me/progress/pages").with(learnerA)
                        .contentType(MediaType.APPLICATION_JSON).content("{nope"))
                .andExpect(status().isBadRequest()).andExpect(jsonPath("$.error").value("VALIDATION_ERROR"));
        mvc.perform(put("/api/v1/me/progress/pages")
                        .contentType(MediaType.APPLICATION_JSON).content("{\"pageIds\":[]}"))
                .andExpect(status().isUnauthorized());
        assertEquals(0, completions());
    }

    /** Spec 079: visitors see only published pages, so publish what the test built first. */
    private void publishAll() throws Exception {
        com.kuky.backend.lessons.PagePublishing.publishAll(mvc, admin, jdbc);
    }
}
