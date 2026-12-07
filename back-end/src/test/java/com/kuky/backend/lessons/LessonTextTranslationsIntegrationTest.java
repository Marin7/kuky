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

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.authentication;
import static org.springframework.security.test.web.servlet.setup.SecurityMockMvcConfigurers.springSecurity;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/**
 * Spec 082: optional Romanian/English translations of lesson page texts — saving (page and blocks),
 * draft/publish/discard, the public shape (an activity's explanation never leaves early) and the
 * translated explanation returned only with a correct check or a reveal.
 */
class LessonTextTranslationsIntegrationTest extends AbstractIntegrationTest {

    @Autowired private WebApplicationContext context;
    @Autowired private JdbcTemplate jdbc;

    private MockMvc mvc;
    private RequestPostProcessor admin;

    @BeforeEach
    void setUp() {
        mvc = MockMvcBuilders.webAppContextSetup(context).apply(springSecurity()).build();
        admin = authentication(new UsernamePasswordAuthenticationToken(
                "a@kuky.es", null, List.of(new SimpleGrantedAuthority("ROLE_ADMIN"))));
        clean();
    }

    @AfterEach
    void cleanUp() {
        clean();
    }

    private void clean() {
        jdbc.update("DELETE FROM lessons"); // cascades to pages and blocks
        jdbc.update("DELETE FROM units");
    }

    // ---- helpers -------------------------------------------------------------------------

    private static String q(String s) {
        return s.replace('\'', '"');
    }

    private static String id(String json) {
        return JsonPath.read(json, "$.id");
    }

    private String create(String url, String json) throws Exception {
        return mvc.perform(post(url).with(admin).contentType(MediaType.APPLICATION_JSON).content(q(json)))
                .andExpect(status().isCreated()).andReturn().getResponse().getContentAsString();
    }

    private ResultActions putJson(String url, String json) throws Exception {
        return mvc.perform(put(url).with(admin).contentType(MediaType.APPLICATION_JSON).content(q(json)));
    }

    /** {lessonId, pageId}. */
    private String[] firstPage() throws Exception {
        String unit = id(create("/api/v1/admin/courses/a1/units", "{'title':'Unidad','description':'D'}"));
        String lesson = id(create("/api/v1/admin/units/" + unit + "/lessons", "{'title':'Lección','description':'D'}"));
        String page = id(create("/api/v1/admin/lessons/" + lesson + "/pages", "{'title':'Los colores','description':'Aprende'}"));
        return new String[] {lesson, page};
    }

    private String blocks(String page) {
        return "/api/v1/admin/lesson-pages/" + page + "/blocks";
    }

    private static String doc(String text) {
        return "{'type':'doc','content':[{'type':'paragraph','content':[{'type':'text','text':'" + text + "'}]}]}";
    }

    private void publishAll() throws Exception {
        PagePublishing.publishAll(mvc, admin, jdbc);
    }

    private String lessonView(String lesson) throws Exception {
        return mvc.perform(get("/api/v1/lessons/" + lesson)).andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString();
    }

    private String button(String page, String label) throws Exception {
        return id(create(blocks(page), "{'type':'BUTTON','content':{'label':'" + label
                + "','color':'primary','size':'MEDIUM'}}"));
    }

    /** A playable choice activity with a translated prompt and explanation; {activity, right, wrong}. */
    private String[] activity(String page) throws Exception {
        String right = button(page, "azul");
        String wrong = button(page, "rojo");
        String act = id(create(blocks(page), "{'type':'ACTIVITY','content':{'prompt':'¿De qué color es el cielo?',"
                + "'explanation':'El cielo es azul.','answerIds':['" + right + "','" + wrong + "'],"
                + "'correctButtonId':'" + right + "','translations':{'ro':{'prompt':'Ce culoare are cerul?',"
                + "'explanation':'Cerul este albastru.'},'en':{'explanation':'The sky is blue.'}}}}"));
        return new String[] {act, right, wrong};
    }

    // ---- US2: saving ---------------------------------------------------------------------

    @Test
    void pageTranslations_areSaved_markTheDraftChanged_andAreClearedWhenAbsent() throws Exception {
        String page = firstPage()[1];
        publishAll();
        String url = "/api/v1/admin/lesson-pages/" + page;
        putJson(url, "{'title':'Los colores','description':'Aprende',"
                + "'translations':{'ro':{'title':' Culorile ','description':'Învață'},'fr':{'title':'x'}}}")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.translations.ro.title").value("Culorile"))
                .andExpect(jsonPath("$.translations.ro.description").value("Învață"))
                .andExpect(jsonPath("$.translations.fr").doesNotExist())
                .andExpect(jsonPath("$.status").value("CHANGED"));
        putJson(url, "{'title':'Los colores','description':'Aprende'}")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.translations").doesNotExist());
    }

    @Test
    void pageTranslations_refuseAnEmptyOriginalAndOverLongValues() throws Exception {
        String url = "/api/v1/admin/lesson-pages/" + firstPage()[1];
        putJson(url, "{'title':'Los colores','description':'','translations':{'ro':{'description':'Învață'}}}")
                .andExpect(status().isUnprocessableEntity());
        putJson(url, "{'title':'Los colores','translations':{'en':{'title':'" + "a".repeat(101) + "'}}}")
                .andExpect(status().isUnprocessableEntity());
    }

    @Test
    void pageCreate_ignoresTranslations() throws Exception {
        String lesson = firstPage()[0];
        String created = create("/api/v1/admin/lessons/" + lesson + "/pages",
                "{'title':'Otra','description':'D','translations':{'ro':{'title':'Alta'}}}");
        assertNull(JsonPath.read(created, "$.translations"));
    }

    @Test
    void blockTranslations_areStoredOutsideTheContent() throws Exception {
        String page = firstPage()[1];
        String text = create(blocks(page), "{'type':'TEXT','content':" + doc("Hola").replace("}]}]}",
                "}]}],'translations':{'en':{'doc':" + doc("Hello") + "}}}") + "}");
        assertEquals("Hello", JsonPath.read(text, "$.translations.en.doc.content[0].content[0].text"));
        assertFalse(((String) JsonPath.read(text, "$.content.type")).isEmpty());
        String stored = jdbc.queryForObject("SELECT content::text FROM lesson_page_blocks WHERE id = ?::uuid",
                String.class, id(text));
        assertFalse(stored.contains("translations"));

        String card = create(blocks(page), "{'type':'FLIP_CARD','content':{'front':{'kind':'ICON','icon':'lightbulb',"
                + "'label':'Pista'},'back':{'kind':'TEXT','text':'el cielo'},'translations':{'en':{'label':'Hint',"
                + "'text':'the sky'}}}}");
        assertEquals("Hint", JsonPath.read(card, "$.translations.en.label"));

        // A button has nothing to translate: the key is ignored.
        String button = create(blocks(page), "{'type':'BUTTON','content':{'label':'Sí','color':'primary',"
                + "'size':'MEDIUM','translations':{'ro':{'label':'Da'}}}}");
        assertFalse(button.contains("\"translations\""));
    }

    @Test
    void blockUpdate_replacesOrClearsTranslations_andRefusesInvalidOnes() throws Exception {
        String page = firstPage()[1];
        String text = id(create(blocks(page), "{'type':'TEXT','content':" + doc("Hola") + "}"));
        String url = "/api/v1/admin/lesson-page-blocks/" + text;
        String withRo = doc("Hola").replace("}]}]}", "}]}],'translations':{'ro':{'doc':" + doc("Salut") + "}}}");
        putJson(url, "{'content':" + withRo + "}").andExpect(status().isOk())
                .andExpect(jsonPath("$.translations.ro.doc.type").value("doc"));
        putJson(url, "{'content':" + doc("Hola") + "}").andExpect(status().isOk())
                .andExpect(jsonPath("$.translations").doesNotExist());

        String card = id(create(blocks(page), "{'type':'FLIP_CARD','content':{'front':{'kind':'ICON',"
                + "'icon':'lightbulb','label':'Pista'},'back':{'kind':'TEXT','text':'el cielo'}}}"));
        putJson("/api/v1/admin/lesson-page-blocks/" + card, "{'content':{'front':{'kind':'ICON','icon':'lightbulb',"
                + "'label':'Pista'},'back':{'kind':'TEXT','text':'el cielo'},'translations':{'ro':{'text':'"
                + "a".repeat(121) + "'}}}}").andExpect(status().isUnprocessableEntity());
        putJson("/api/v1/admin/lesson-page-blocks/" + card, "{'content':{'front':{'kind':'ICON','icon':'lightbulb',"
                + "'label':''},'back':{'kind':'TEXT','text':'el cielo'},'translations':{'ro':{'label':'Indiciu'}}}}")
                .andExpect(status().isUnprocessableEntity());
        putJson("/api/v1/admin/lesson-page-blocks/" + card, "{'content':{'front':{'kind':'ICON','icon':'lightbulb',"
                + "'label':'Pista'},'back':{'kind':'TEXT','text':'el cielo'},'translations':{'ro':{'label':3}}}}")
                .andExpect(status().isUnprocessableEntity());
    }

    @Test
    void groupChildren_canBeTranslated() throws Exception {
        String page = firstPage()[1];
        String group = id(create(blocks(page), "{'type':'GROUP','content':{}}"));
        String child = create(blocks(page), "{'type':'TEXT','parentId':'" + group + "','content':"
                + doc("Hola").replace("}]}]}", "}]}],'translations':{'ro':{'doc':" + doc("Salut") + "}}}") + "}");
        assertEquals("doc", JsonPath.read(child, "$.translations.ro.doc.type"));
    }

    @Test
    void unlinkingADeletedButton_keepsTheActivityTranslations() throws Exception {
        String page = firstPage()[1];
        String[] a = activity(page);
        mvc.perform(delete("/api/v1/admin/lesson-page-blocks/" + a[2]).with(admin)).andExpect(status().isNoContent());
        String stored = jdbc.queryForObject("SELECT translations::text FROM lesson_page_blocks WHERE id = ?::uuid",
                String.class, a[0]);
        assertTrue(stored.contains("Cerul este albastru."));
    }

    // ---- US1: public shape, draft/publish ------------------------------------------------

    @Test
    void publicLesson_carriesPublishedTranslations_withoutActivityExplanations() throws Exception {
        String[] lp = firstPage();
        putJson("/api/v1/admin/lesson-pages/" + lp[1], "{'title':'Los colores','description':'Aprende',"
                + "'translations':{'ro':{'description':'Învață'}}}").andExpect(status().isOk());
        create(blocks(lp[1]), "{'type':'TEXT','content':" + doc("Hola").replace("}]}]}",
                "}]}],'translations':{'en':{'doc':" + doc("Hello") + "}}}") + "}");
        String[] a = activity(lp[1]);
        create(blocks(lp[1]), "{'type':'TEXT','content':" + doc("Sin traducción") + "}");
        publishAll();

        String view = lessonView(lp[0]);
        assertEquals("Învață", JsonPath.read(view, "$.pages[0].translations.ro.description"));
        assertEquals("Hello", JsonPath.read(view, "$.pages[0].blocks[0].translations.en.doc.content[0].content[0].text"));
        String activityId = JsonPath.read(view, "$.pages[0].blocks[3].id");
        assertEquals(a[0], activityId);
        assertEquals("Ce culoare are cerul?", JsonPath.read(view, "$.pages[0].blocks[3].translations.ro.prompt"));
        assertFalse(view.contains("Cerul este albastru."));
        assertFalse(view.contains("The sky is blue."));
        assertFalse(view.contains("El cielo es azul."));
        assertFalse(((java.util.Map<?, ?>) JsonPath.read(view, "$.pages[0].blocks[4]")).containsKey("translations"));
    }

    @Test
    void draftTranslations_areInvisibleUntilPublished_andDiscardRestoresThem() throws Exception {
        String[] lp = firstPage();
        String pageUrl = "/api/v1/admin/lesson-pages/" + lp[1];
        putJson(pageUrl, "{'title':'Los colores','description':'Aprende','translations':{'ro':{'title':'Culorile'}}}")
                .andExpect(status().isOk());
        String text = id(create(blocks(lp[1]), "{'type':'TEXT','content':" + doc("Hola").replace("}]}]}",
                "}]}],'translations':{'ro':{'doc':" + doc("Salut") + "}}}") + "}"));
        publishAll();

        putJson(pageUrl, "{'title':'Los colores','description':'Aprende','translations':{'ro':{'title':'Culori'}}}")
                .andExpect(status().isOk());
        putJson("/api/v1/admin/lesson-page-blocks/" + text, "{'content':" + doc("Hola") + "}").andExpect(status().isOk());
        String view = lessonView(lp[0]);
        assertEquals("Culorile", JsonPath.read(view, "$.pages[0].translations.ro.title"));
        assertEquals("doc", JsonPath.read(view, "$.pages[0].blocks[0].translations.ro.doc.type"));

        mvc.perform(get(pageUrl + "/preview").with(admin)).andExpect(status().isOk())
                .andExpect(jsonPath("$.translations.ro.title").value("Culori"))
                .andExpect(jsonPath("$.blocks[0].translations").doesNotExist());

        mvc.perform(post(pageUrl + "/discard").with(admin)).andExpect(status().isOk());
        mvc.perform(get(pageUrl).with(admin)).andExpect(jsonPath("$.translations.ro.title").value("Culorile"));
        mvc.perform(get(blocks(lp[1])).with(admin))
                .andExpect(jsonPath("$[0].translations.ro.doc.type").value("doc"));
    }

    @Test
    void preview_carriesFullActivityTranslations() throws Exception {
        String page = firstPage()[1];
        activity(page);
        mvc.perform(get("/api/v1/admin/lesson-pages/" + page + "/preview").with(admin)).andExpect(status().isOk())
                .andExpect(jsonPath("$.blocks[2].translations.ro.explanation").value("Cerul este albastru."));
    }

    // ---- US3: explanations only with a correct check or a reveal ---------------------------

    private String check(String block, String json) throws Exception {
        return mvc.perform(post("/api/v1/lesson-page-blocks/" + block + "/check")
                        .contentType(MediaType.APPLICATION_JSON).content(q(json)))
                .andExpect(status().isOk()).andReturn().getResponse().getContentAsString();
    }

    @Test
    void check_returnsTranslatedExplanationsOnlyWhenCorrect() throws Exception {
        String page = firstPage()[1];
        String[] a = activity(page);
        publishAll();

        String wrong = check(a[0], "{'buttonId':'" + a[2] + "'}");
        assertFalse(wrong.contains("explanationTranslations"));
        assertFalse(wrong.contains("albastru"));

        String right = check(a[0], "{'buttonId':'" + a[1] + "'}");
        assertEquals("Cerul este albastru.", JsonPath.read(right, "$.explanationTranslations.ro"));
        assertEquals("The sky is blue.", JsonPath.read(right, "$.explanationTranslations.en"));
        assertEquals("El cielo es azul.", JsonPath.read(right, "$.explanation"));
    }

    @Test
    void check_withoutExplanation_hasNoTranslations_evenWithATranslatedPrompt() throws Exception {
        String page = firstPage()[1];
        String right = button(page, "azul");
        String wrong = button(page, "rojo");
        String act = id(create(blocks(page), "{'type':'ACTIVITY','content':{'prompt':'¿Color?','explanation':'',"
                + "'answerIds':['" + right + "','" + wrong + "'],'correctButtonId':'" + right + "',"
                + "'translations':{'ro':{'prompt':'Culoare?'}}}}"));
        publishAll();
        String res = check(act, "{'buttonId':'" + right + "'}");
        assertFalse(res.contains("explanation"));
    }

    @Test
    void draftOnlyExplanationTranslations_neverLeakBeforePublish() throws Exception {
        String page = firstPage()[1];
        String[] a = activity(page);
        publishAll();
        putJson("/api/v1/admin/lesson-page-blocks/" + a[0], "{'content':{'prompt':'¿De qué color es el cielo?',"
                + "'explanation':'El cielo es azul.','answerIds':['" + a[1] + "','" + a[2] + "'],'correctButtonId':'"
                + a[1] + "','translations':{'ro':{'explanation':'Nou'}}}}").andExpect(status().isOk());
        String right = check(a[0], "{'buttonId':'" + a[1] + "'}");
        assertEquals("Cerul este albastru.", JsonPath.read(right, "$.explanationTranslations.ro"));
        assertFalse(right.contains("Nou"));
    }

    @Test
    void reveal_includesTranslatedExplanation() throws Exception {
        String page = firstPage()[1];
        String input = id(create(blocks(page), "{'type':'TEXT_INPUT','content':{'label':''}}"));
        String fill = id(create(blocks(page), "{'type':'FILL_ANSWER','content':{'prompt':'Yo ___ Ana',"
                + "'inputId':'" + input + "','answers':['soy'],'explanation':'Ser.',"
                + "'translations':{'en':{'prompt':'I ___ Ana','explanation':'To be.'}}}}"));
        publishAll();
        String res = mvc.perform(post("/api/v1/lesson-page-blocks/" + fill + "/reveal"))
                .andExpect(status().isOk()).andReturn().getResponse().getContentAsString();
        assertEquals("To be.", JsonPath.read(res, "$.explanationTranslations.en"));
        String wrong = check(fill, "{'answer':'eres'}");
        assertFalse(wrong.contains("To be."));
    }
}
