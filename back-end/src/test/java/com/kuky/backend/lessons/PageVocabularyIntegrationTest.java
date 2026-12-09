package com.kuky.backend.lessons;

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

import java.util.List;
import java.util.UUID;

import static org.hamcrest.Matchers.hasSize;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.authentication;
import static org.springframework.security.test.web.servlet.setup.SecurityMockMvcConfigurers.springSecurity;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/**
 * Spec 084: a page's vocabulary list — saved into the draft, published/discarded with the page, shown
 * (published only) in the public lesson and (draft) in the preview; validation; teacher-only. Also checks
 * that the spec 082 translation fields are gone.
 */
class PageVocabularyIntegrationTest extends AbstractIntegrationTest {

    @Autowired private WebApplicationContext context;
    @Autowired private JdbcTemplate jdbc;

    private MockMvc mvc;
    private RequestPostProcessor admin;
    private RequestPostProcessor student;

    @BeforeEach
    void setUp() {
        mvc = MockMvcBuilders.webAppContextSetup(context).apply(springSecurity()).build();
        admin = authentication(new UsernamePasswordAuthenticationToken(
                "a@kuky.es", null, List.of(new SimpleGrantedAuthority("ROLE_ADMIN"))));
        student = authentication(new UsernamePasswordAuthenticationToken(
                "s@kuky.es", null, List.of(new SimpleGrantedAuthority("ROLE_STUDENT"))));
        clean();
    }

    @AfterEach
    void cleanUp() {
        clean();
    }

    private void clean() {
        jdbc.update("DELETE FROM lessons"); // cascades to pages and both block tables
        jdbc.update("DELETE FROM units");
    }

    // ---- helpers ---------------------------------------------------------------------------

    private static String body(String title, String description) {
        return "{\"title\":\"" + title + "\",\"description\":\"" + description + "\"}";
    }

    private static String word(String id, String es, String ro, String en) {
        return "{" + (id == null ? "" : "\"id\":\"" + id + "\",") + "\"es\":\"" + es + "\",\"ro\":\"" + ro
                + "\",\"en\":\"" + en + "\"}";
    }

    private static String words(String... words) {
        return "{\"words\":[" + String.join(",", words) + "]}";
    }

    private String id(String json) {
        return JsonPath.read(json, "$.id");
    }

    private String create(String url, String json) throws Exception {
        return mvc.perform(post(url).with(admin).contentType(MediaType.APPLICATION_JSON).content(json))
                .andExpect(status().isCreated()).andReturn().getResponse().getContentAsString();
    }

    private String lesson() throws Exception {
        String unit = id(create("/api/v1/admin/courses/b1/units", body("Unidad", "Descripción")));
        return id(create("/api/v1/admin/units/" + unit + "/lessons", body("Lección", "Descripción")));
    }

    private String page(String lesson) throws Exception {
        return id(create("/api/v1/admin/lessons/" + lesson + "/pages", body("Página", "")));
    }

    private ResultActions putWords(String page, String json, RequestPostProcessor who) throws Exception {
        return mvc.perform(put("/api/v1/admin/lesson-pages/" + page + "/vocabulary").with(who)
                .contentType(MediaType.APPLICATION_JSON).content(json));
    }

    private void publish(String page) throws Exception {
        mvc.perform(post("/api/v1/admin/lesson-pages/" + page + "/publish").with(admin))
                .andExpect(status().isOk());
    }

    // ---- tests -----------------------------------------------------------------------------

    @Test
    void saveAssignsIdsAndReturnsTheDraftList() throws Exception {
        String page = page(lesson());
        putWords(page, words(word(null, " el  pasillo ", "hol", "hallway"), word(null, "la cocina", "bucătărie", "")),
                admin)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.vocabulary", hasSize(2)))
                .andExpect(jsonPath("$.vocabulary[0].es").value("el pasillo"))
                .andExpect(jsonPath("$.vocabulary[0].id").isString())
                .andExpect(jsonPath("$.vocabulary[1].en").value(""))
                .andExpect(jsonPath("$.status").value("DRAFT"));

        mvc.perform(get("/api/v1/admin/lesson-pages/" + page).with(admin))
                .andExpect(jsonPath("$.vocabulary", hasSize(2)))
                .andExpect(jsonPath("$.vocabulary[1].ro").value("bucătărie"));
    }

    @Test
    void draftChangesOnlyWhenTheListChanges() throws Exception {
        String page = page(lesson());
        String saved = putWords(page, words(word(null, "casa", "casă", "")), admin)
                .andReturn().getResponse().getContentAsString();
        String wordId = JsonPath.read(saved, "$.vocabulary[0].id");
        publish(page);

        putWords(page, words(word(wordId, "casa", "casă", "")), admin)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("PUBLISHED"));

        putWords(page, words(word(wordId, "casa", "casă", "house")), admin)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("CHANGED"));
    }

    @Test
    void visitorsSeeOnlyThePublishedListAndPreviewShowsTheDraft() throws Exception {
        String lesson = lesson();
        String page = page(lesson);
        putWords(page, words(word(null, "casa", "casă", "")), admin).andExpect(status().isOk());
        publish(page);
        putWords(page, words(word(null, "perro", "câine", "dog")), admin).andExpect(status().isOk());

        mvc.perform(get("/api/v1/lessons/" + lesson))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.pages[0].vocabulary", hasSize(1)))
                .andExpect(jsonPath("$.pages[0].vocabulary[0].es").value("casa"))
                .andExpect(jsonPath("$.pages[0].translations").doesNotExist());

        mvc.perform(get("/api/v1/admin/lesson-pages/" + page + "/preview").with(admin))
                .andExpect(jsonPath("$.vocabulary[0].es").value("perro"))
                .andExpect(jsonPath("$.translations").doesNotExist());
    }

    @Test
    void publishCopiesAndDiscardRestoresTheList() throws Exception {
        String lesson = lesson();
        String page = page(lesson);
        putWords(page, words(word(null, "casa", "casă", "")), admin);
        publish(page);
        putWords(page, words(word(null, "perro", "câine", "dog")), admin);

        mvc.perform(post("/api/v1/admin/lesson-pages/" + page + "/discard").with(admin))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("PUBLISHED"))
                .andExpect(jsonPath("$.vocabulary[0].es").value("casa"));

        putWords(page, words(word(null, "gato", "pisică", "cat")), admin);
        publish(page);
        mvc.perform(get("/api/v1/lessons/" + lesson))
                .andExpect(jsonPath("$.pages[0].vocabulary[0].es").value("gato"));
    }

    @Test
    void emptyListIsValidAndShownAsEmpty() throws Exception {
        String lesson = lesson();
        String page = page(lesson);
        putWords(page, words(), admin).andExpect(status().isOk()).andExpect(jsonPath("$.vocabulary", hasSize(0)));
        publish(page);
        mvc.perform(get("/api/v1/lessons/" + lesson)).andExpect(jsonPath("$.pages[0].vocabulary", hasSize(0)));
    }

    @Test
    void invalidListsAre422() throws Exception {
        String page = page(lesson());
        StringBuilder many = new StringBuilder();
        for (int i = 0; i < 21; i++) {
            many.append(i == 0 ? "" : ",").append(word(null, "palabra " + i, "x", ""));
        }
        putWords(page, "{\"words\":[" + many + "]}", admin)
                .andExpect(status().isUnprocessableEntity())
                .andExpect(jsonPath("$.error").value("VALIDATION_ERROR"));
        putWords(page, words(word(null, "casa", "casă", ""), word(null, "CASA", "", "house")), admin)
                .andExpect(status().isUnprocessableEntity());
        putWords(page, words(word(null, "casa", "", "")), admin)
                .andExpect(status().isUnprocessableEntity());
        putWords(page, words(word(null, "a".repeat(61), "x", "")), admin)
                .andExpect(status().isUnprocessableEntity());
        putWords(page, words(word(null, "", "x", "")), admin)
                .andExpect(status().isUnprocessableEntity());
    }

    @Test
    void missingWordsIs400() throws Exception {
        putWords(page(lesson()), "{}", admin).andExpect(status().isBadRequest());
    }

    @Test
    void onlyTheTeacherCanEditAndUnknownPagesAre404() throws Exception {
        String page = page(lesson());
        putWords(page, words(word(null, "casa", "casă", "")), student).andExpect(status().isForbidden());
        putWords(UUID.randomUUID().toString(), words(), admin)
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.error").value("LESSON_PAGE_NOT_FOUND"));
    }

    @Test
    void spec082TranslationsAreIgnoredOnBlocksAndPages() throws Exception {
        String page = page(lesson());
        String block = id(create("/api/v1/admin/lesson-pages/" + page + "/blocks",
                "{\"type\":\"TEXT\",\"content\":{\"type\":\"doc\",\"content\":[{\"type\":\"paragraph\","
                        + "\"content\":[{\"type\":\"text\",\"text\":\"Hola\"}]}],"
                        + "\"translations\":{\"ro\":{\"doc\":\"x\"}}}}"));
        mvc.perform(get("/api/v1/admin/lesson-pages/" + page + "/blocks").with(admin))
                .andExpect(jsonPath("$[0].id").value(block))
                .andExpect(jsonPath("$[0].translations").doesNotExist())
                .andExpect(jsonPath("$[0].content.translations").doesNotExist());

        mvc.perform(put("/api/v1/admin/lesson-pages/" + page).with(admin).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"title\":\"Página\",\"description\":\"\",\"translations\":{\"ro\":{\"title\":\"x\"}}}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.translations").doesNotExist());
    }
}
