package com.kuky.backend.lessons;

import com.jayway.jsonpath.JsonPath;
import com.kuky.backend.AbstractIntegrationTest;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.test.web.servlet.request.RequestPostProcessor;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.web.context.WebApplicationContext;

import java.util.Collections;
import java.util.List;
import java.util.Map;

import static org.hamcrest.Matchers.hasSize;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.authentication;
import static org.springframework.security.test.web.servlet.setup.SecurityMockMvcConfigurers.springSecurity;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/** Spec 099: the SCENE lesson block through the API — authoring, public page, check and reveal. */
class SceneBlockIntegrationTest extends AbstractIntegrationTest {

    @Autowired private WebApplicationContext context;
    @Autowired private JdbcTemplate jdbc;

    private MockMvc mvc;
    private RequestPostProcessor admin;
    private String unit;
    private String lesson;
    private String page;

    @BeforeEach
    void setUp() throws Exception {
        mvc = MockMvcBuilders.webAppContextSetup(context).apply(springSecurity()).build();
        admin = authentication(new UsernamePasswordAuthenticationToken(
                "a@kuky.es", null, List.of(new SimpleGrantedAuthority("ROLE_ADMIN"))));
        clean();
        unit = created("/api/v1/admin/courses/a1/units", "{'title':'U','description':'d'}");
        lesson = created("/api/v1/admin/units/" + unit + "/lessons", "{'title':'L','description':'d'}");
        page = created("/api/v1/admin/lessons/" + lesson + "/pages", "{'title':'P','description':''}");
    }

    @AfterEach
    void clean() {
        jdbc.update("DELETE FROM lessons");
        jdbc.update("DELETE FROM units");
        jdbc.update("DELETE FROM lesson_audio");
    }

    /** Single quotes for readability. */
    private static String q(String s) {
        return s.replace('\'', '"');
    }

    private ResultActions send(String url, String json) throws Exception {
        return mvc.perform(post(url).with(admin).contentType(MediaType.APPLICATION_JSON).content(q(json)));
    }

    private String created(String url, String json) throws Exception {
        return JsonPath.read(send(url, json).andExpect(status().isCreated()).andReturn().getResponse()
                .getContentAsString(), "$.id");
    }

    private String blocksUrl() {
        return "/api/v1/admin/lesson-pages/" + page + "/blocks";
    }

    private static String block(String content) {
        return "{'type':'SCENE','content':" + content + "}";
    }

    private ResultActions update(String id, String content) throws Exception {
        return mvc.perform(put("/api/v1/admin/lesson-page-blocks/" + id).with(admin)
                .contentType(MediaType.APPLICATION_JSON).content(q("{'content':" + content + "}")));
    }

    private void publish() throws Exception {
        PagePublishing.publishAll(mvc, admin, jdbc);
    }

    private String upload() throws Exception {
        return JsonPath.read(mvc.perform(multipart("/api/v1/admin/lesson-audio")
                        .file(new MockMultipartFile("file", "respuesta-secreta.mp3", "audio/mpeg", LessonAudioIntegrationTest.mp3(64)))
                        .with(admin)).andExpect(status().isCreated()).andReturn().getResponse().getContentAsString(), "$.id");
    }

    /** As a signed-out visitor. */
    private ResultActions answer(String id, String verb, String json) throws Exception {
        return mvc.perform(post("/api/v1/lesson-page-blocks/" + id + "/" + verb)
                .contentType(MediaType.APPLICATION_JSON).content(q(json)));
    }

    private String publicLesson() throws Exception {
        return mvc.perform(get("/api/v1/lessons/" + lesson)).andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString(java.nio.charset.StandardCharsets.UTF_8);
    }

    private static String talk(String clip) {
        return "{'prompt':'Responde','explanation':'SECRETO-E','character':'Martin','messages':["
                + "{'text':'¿Cómo te llamas?','reply':{'kind':'OPTIONS','options':['Uno','Dos','Tres'],'correct':1}},"
                + "{'audioId':'" + clip + "','reply':{'kind':'TEXT','answers':['SECRETO-A','otra']}},"
                + "{'text':'SECRETO-M'}]}";
    }

    @Test
    void draftsMayBeUnfinished_andVisitorsSeeOnlyFinishedScenes() throws Exception {
        String id = created(blocksUrl(), block("{'character':'Paula'}"));
        publish();
        assertFalse(publicLesson().contains(id));
        answer(id, "check", "{'step':0,'option':1}").andExpect(status().isNotFound())
                .andExpect(jsonPath("$.error").value("LESSON_PAGE_BLOCK_NOT_FOUND"));
        update(id, "{'character':'Martin','messages':[{'text':'Hola','reply':{'kind':'OPTIONS','options':['a','',''],'correct':0}}]}")
                .andExpect(status().isOk());
        publish();
        assertFalse(publicLesson().contains(id));
        update(id, talk(upload())).andExpect(status().isOk());
        assertFalse(publicLesson().contains(id), "still a draft");
        publish();
        assertTrue(publicLesson().contains(id));
    }

    @Test
    void theTeacherGetsEverything_withTheClipVersion() throws Exception {
        String clip = upload();
        String id = created(blocksUrl(), block(talk(clip)));
        mvc.perform(get(blocksUrl()).with(admin))
                .andExpect(jsonPath("$[0].content.explanation").value("SECRETO-E"))
                .andExpect(jsonPath("$[0].content.messages[0].reply.correct").value(1))
                .andExpect(jsonPath("$[0].content.messages[1].audioVersion").value(1));
        mvc.perform(multipart(org.springframework.http.HttpMethod.PUT, "/api/v1/admin/lesson-audio/" + clip + "/file")
                .file(new MockMultipartFile("file", "b.mp3", "audio/mpeg", LessonAudioIntegrationTest.mp3(80)))
                .with(admin)).andExpect(status().isOk());
        mvc.perform(get(blocksUrl()).with(admin))
                .andExpect(jsonPath("$[0].content.messages[1].audioVersion").value(2));
        String stored = jdbc.queryForObject("SELECT content::text FROM lesson_page_blocks WHERE id = ?::uuid", String.class, id);
        assertFalse(stored.contains("audioVersion"));
    }

    @Test
    void invalidContentIsRefused() throws Exception {
        for (String who : new String[] {"{}", "{'character':'Lucía'}", "{'character':null}"}) {
            send(blocksUrl(), block(who)).andExpect(status().isUnprocessableEntity())
                    .andExpect(jsonPath("$.error").value("VALIDATION_ERROR"));
        }
        String clip = upload();
        send(blocksUrl(), block("{'character':'Paula','messages':[{'text':'a','audioId':'" + clip + "'}]}")).andExpect(status().isUnprocessableEntity());
        send(blocksUrl(), block("{'character':'Paula','messages':[{'text':'a','reply':{'kind':'OPTIONS','options':['x','x','y'],'correct':0}}]}"))
                .andExpect(status().isUnprocessableEntity());
        send(blocksUrl(), block("{'character':'Paula','messages':[" + String.join(",", Collections.nCopies(11, "{'text':'a'}")) + "]}"))
                .andExpect(status().isConflict()).andExpect(jsonPath("$.error").value("ACTIVITY_FULL"));
        send(blocksUrl(), block("{'character':'Paula','messages':[{'audioId':'00000000-0000-0000-0000-000000000001'}]}"))
                .andExpect(status().isNotFound()).andExpect(jsonPath("$.error").value("LESSON_AUDIO_NOT_FOUND"));
        String group = created(blocksUrl(), "{'type':'GROUP','content':{}}");
        send(blocksUrl(), "{'type':'SCENE','content':{'character':'Paula'},'parentId':'" + group + "'}").andExpect(status().isUnprocessableEntity());

        String theory = created("/api/v1/admin/units/" + unit + "/lessons", "{'title':'T','description':'d','kind':'THEORY'}");
        String theoryPage = JsonPath.read(mvc.perform(get("/api/v1/admin/lessons/" + theory + "/pages").with(admin))
                .andReturn().getResponse().getContentAsString(), "$[0].id");
        send("/api/v1/admin/lesson-pages/" + theoryPage + "/blocks", block("{'character':'Paula'}")).andExpect(status().isUnprocessableEntity());
    }

    @Test
    void thePageGivesNothingAway_andEachRightReplyBringsTheNextMessages() throws Exception {
        String clip = upload();
        String id = created(blocksUrl(), block(talk(clip)));
        publish();
        String shown = publicLesson();
        assertFalse(shown.contains("SECRETO"), shown);
        assertFalse(shown.contains("correct"), shown);
        assertFalse(shown.contains(clip), shown);
        List<Map<String, Object>> scenes = JsonPath.read(shown, "$..blocks[?(@.type=='SCENE')].content");
        assertEquals(java.util.Set.of("prompt", "character", "hasAudio", "opening"), scenes.get(0).keySet());
        assertEquals(true, scenes.get(0).get("hasAudio"));

        answer(id, "check", "{'step':0,'option':0}").andExpect(status().isOk())
                .andExpect(content().json("{\"correct\":false}", org.springframework.test.json.JsonCompareMode.STRICT));
        String next = answer(id, "check", "{'step':0,'option':1}").andExpect(status().isOk())
                .andExpect(jsonPath("$.correct").value(true)).andExpect(jsonPath("$.explanation").doesNotExist())
                .andExpect(jsonPath("$.next", hasSize(1))).andExpect(jsonPath("$.next[0].step").value(1))
                .andExpect(jsonPath("$.next[0].audioId").value(clip)).andExpect(jsonPath("$.next[0].audioVersion").value(1))
                .andExpect(jsonPath("$.next[0].reply.kind").value("TEXT"))
                .andReturn().getResponse().getContentAsString();
        assertFalse(next.contains("SECRETO") || next.contains("respuesta-secreta"), next);

        answer(id, "check", "{'step':1,'answer':'nada'}").andExpect(jsonPath("$.correct").value(false))
                .andExpect(jsonPath("$.next").doesNotExist());
        answer(id, "check", "{'step':1,'answer':' OTRA '}").andExpect(jsonPath("$.correct").value(true))
                .andExpect(jsonPath("$.next[0].text").value("SECRETO-M"))
                .andExpect(jsonPath("$.explanation").value("SECRETO-E"));
        answer(id, "reveal", "{'step':1}").andExpect(status().isOk())
                .andExpect(jsonPath("$.answer").value("SECRETO-A"))
                .andExpect(jsonPath("$.next[0].text").value("SECRETO-M"))
                .andExpect(jsonPath("$.explanation").value("SECRETO-E"));
    }

    @Test
    void anEndWithNothingElseHasAnEmptyNext() throws Exception {
        String id = created(blocksUrl(), block("{'character':'Chica','messages':[{'text':'a','reply':{'kind':'TEXT','answers':['b']}}]}"));
        publish();
        answer(id, "check", "{'step':0,'answer':'b'}").andExpect(jsonPath("$.next", hasSize(0)))
                .andExpect(jsonPath("$.explanation").doesNotExist());
    }

    @Test
    void linesWithoutAReplyComeTogether_upToTheNextQuestion() throws Exception {
        String id = created(blocksUrl(), block("{'character':'Paula','messages':[{'text':'uno'},{'text':'dos'},"
                + "{'text':'tres','reply':{'kind':'TEXT','answers':['sí']}},{'text':'cuatro'},{'text':'cinco'}]}"));
        publish();
        List<List<Object>> opening = JsonPath.read(publicLesson(), "$..blocks[?(@.type=='SCENE')].content.opening");
        assertEquals(3, opening.get(0).size());
        answer(id, "check", "{'step':0,'answer':'sí'}").andExpect(status().isNotFound());
        answer(id, "check", "{'step':2,'answer':'sí'}").andExpect(jsonPath("$.next", hasSize(2)));
    }

    @Test
    void badRequests() throws Exception {
        String id = created(blocksUrl(), block(talk(upload())));
        publish();
        for (String step : new String[] {"2", "3", "-1"}) {
            answer(id, "check", "{'step':" + step + ",'option':1,'answer':'a'}").andExpect(status().isNotFound());
            answer(id, "reveal", "{'step':" + step + "}").andExpect(status().isNotFound());
        }
        for (String body : new String[] {"{}", "{'option':1}", "{'step':0}", "{'step':0,'option':3}", "{'step':0,'answer':'Dos'}",
                "{'step':1}", "{'step':1,'option':0}"}) {
            answer(id, "check", body).andExpect(status().isUnprocessableEntity());
        }
        answer(id, "check", "{'step':1,'answer':'" + "x".repeat(501) + "'}").andExpect(jsonPath("$.correct").value(false));
        answer(id, "reveal", "{'step':0}").andExpect(status().isUnprocessableEntity());
        mvc.perform(post("/api/v1/lesson-page-blocks/" + id + "/reveal")).andExpect(status().isUnprocessableEntity());
    }

    @Test
    void visitorsAreCheckedAgainstThePublishedVersion_andDiscardRestoresIt() throws Exception {
        String clip = upload();
        String id = created(blocksUrl(), block(talk(clip)));
        publish();
        update(id, talk(clip).replace("'correct':1", "'correct':2")).andExpect(status().isOk());
        answer(id, "check", "{'step':0,'option':1}").andExpect(jsonPath("$.correct").value(true));
        // The draft preview shows the teacher's version, with the opening ready to play.
        mvc.perform(get("/api/v1/admin/lesson-pages/" + page + "/preview").with(admin)).andExpect(status().isOk())
                .andExpect(jsonPath("$.blocks[0].content.opening", hasSize(1)))
                .andExpect(jsonPath("$.blocks[0].content.messages[0].reply.correct").value(2));
        send("/api/v1/admin/lesson-pages/" + page + "/discard", "{}").andExpect(status().isOk());
        mvc.perform(get(blocksUrl()).with(admin))
                .andExpect(jsonPath("$[0].content.messages[0].reply.correct").value(1));
    }
}
