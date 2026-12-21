package dev.luna.learning;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import io.quarkus.test.junit.QuarkusTest;
import io.quarkus.test.common.http.TestHTTPResource;
import org.junit.jupiter.api.Test;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import static org.junit.jupiter.api.Assertions.*;

@QuarkusTest
class LearningResourceTest {
    @TestHTTPResource URI base;
    private final HttpClient client = HttpClient.newHttpClient();
    private final ObjectMapper mapper = new ObjectMapper();

    private HttpResponse<String> get(String path) throws Exception {
        return client.send(HttpRequest.newBuilder(base.resolve(path)).GET().build(), HttpResponse.BodyHandlers.ofString());
    }
    private HttpResponse<String> evaluate(String body) throws Exception {
        return client.send(HttpRequest.newBuilder(base.resolve("/api/v1/lessons/fool-first-step/steps/04-context/evaluate"))
                .header("Content-Type", "application/json")
                .POST(HttpRequest.BodyPublishers.ofString(body)).build(), HttpResponse.BodyHandlers.ofString());
    }
    private HttpResponse<String> classify(String body) throws Exception {
        return post("/api/v1/lessons/fool-first-step/steps/09-observe-interpret/classify", body);
    }
    private HttpResponse<String> post(String path, String body) throws Exception {
        return client.send(HttpRequest.newBuilder(base.resolve(path))
                .header("Content-Type", "application/json").POST(HttpRequest.BodyPublishers.ofString(body)).build(),
                HttpResponse.BodyHandlers.ofString());
    }

    @Test
    void magicianHasItsOwnPublicContentAndAssessments() throws Exception {
        var path = "/api/v1/lessons/magician-intention-to-action";
        var response = get(path);
        assertEquals(200, response.statusCode());
        var lesson = json(response);
        assertEquals(1, lesson.get("contentVersion").asInt());
        assertEquals(16, lesson.get("steps").size());
        assertEquals(4, lesson.get("paths").size());
        for (var section : lesson.get("paths")) assertEquals(4, section.get("stepIds").size());
        assertFalse(response.body().contains("expectedCategoryId"));
        assertFalse(response.body().contains("expectedOptionId"));
        assertFalse(response.body().contains("assessments"));
        assertFalse(response.body().contains("A frase escrita é resultado"));
        assertEquals("magician-intention-to-action", json(get("/api/v1/modules/major-arcana"))
                .get("children").get(1).get("id").asText());

        var definitions = post(path + "/steps/03-classify-action/classify", """
                {"contentVersion":1,"assignments":[
                  {"itemId":"goal","categoryId":"action"}, {"itemId":"notes","categoryId":"resource"},
                  {"itemId":"summarize","categoryId":"skill"}, {"itemId":"sentence","categoryId":"action"}]}
                """);
        assertEquals(200, definitions.statusCode());
        assertFalse(json(definitions).get("correct").asBoolean());
        assertEquals("intention", json(definitions).get("items").get(0).get("expectedCategoryId").asText());
        assertTrue(json(definitions).get("explanation").asText().startsWith("Se a intenção está clara"));

        var classification = path + "/steps/08-classify-evidence/classify";
        var assignments = """
                {"contentVersion":1,"assignments":[
                  {"itemId":"objects","categoryId":"observation"}, {"itemId":"resources","categoryId":"association"},
                  {"itemId":"mastery","categoryId":"unsupported"}, {"itemId":"hands","categoryId":"observation"}]}
                """;
        var evidence = post(classification, assignments);
        assertEquals(200, evidence.statusCode());
        assertTrue(json(evidence).get("correct").asBoolean());
        assertEquals(400, post(classification, assignments.replace("hands", "objects")).statusCode());
        assertEquals(400, post(classification, assignments.replace("observation", "unknown")).statusCode());
        assertEquals(409, post(classification, assignments.replace("\"contentVersion\":1", "\"contentVersion\":4")).statusCode());

        for (var option : java.util.List.of("organize", "slides", "rehearse")) {
            var choice = post(path + "/steps/10-context/evaluate", mapper.writeValueAsString(
                    java.util.Map.of("contentVersion", 1, "selectedOptionId", option)));
            assertEquals(200, choice.statusCode());
            assertEquals(option.equals("rehearse"), json(choice).get("correct").asBoolean());
            assertEquals("rehearse", json(choice).get("expectedOptionId").asText());
            assertFalse(json(choice).get("selectedOptionFeedback").asText().isBlank());
        }
    }
    @Test
    void classificationHttpContract() throws Exception {
        var incomplete = classify("{\"contentVersion\":4,\"assignments\":[]}");
        assertEquals(400, incomplete.statusCode());
        assertEquals("INCOMPLETE_CLASSIFICATION", json(incomplete).get("code").asText());
        var assignments = java.util.List.of(
                new dev.luna.learning.application.LearningService.Assignment("rose-visible", "observation"),
                new dev.luna.learning.application.LearningService.Assignment("rose-meaning", "interpretation"),
                new dev.luna.learning.application.LearningService.Assignment("dog-contact", "observation"),
                new dev.luna.learning.application.LearningService.Assignment("dog-attention", "interpretation"));
        var body = mapper.writeValueAsString(java.util.Map.of("contentVersion", 4, "assignments", assignments));
        var correct = classify(body);
        assertEquals(200, correct.statusCode());
        assertTrue(json(correct).get("correct").asBoolean());
        assertEquals(4, json(correct).get("items").size());
        assertEquals(409, classify(body.replace("\"contentVersion\":4", "\"contentVersion\":2")).statusCode());
        var incorrect = classify(body.replace("interpretation", "observation"));
        assertEquals(200, incorrect.statusCode());
        assertFalse(json(incorrect).get("correct").asBoolean());
    }
    private JsonNode json(HttpResponse<String> response) throws Exception { return mapper.readTree(response.body()); }

    @Test
    void catalogHierarchyAndPublicLesson() throws Exception {
        var trails = get("/api/v1/trails");
        assertEquals(200, trails.statusCode());
        assertEquals(3, json(trails).size());
        var course = get("/api/v1/courses/tarot-cards-foundations");
        assertEquals(200, course.statusCode());
        assertEquals("tarot", json(course).get("parentId").asText());
        assertEquals("tarot-foundations", json(course).get("children").get(0).get("id").asText());
        assertEquals("AVAILABLE", json(course).get("children").get(0).get("status").asText());
        assertEquals("major-arcana", json(course).get("children").get(1).get("id").asText());
        var module = get("/api/v1/modules/major-arcana");
        assertEquals(200, module.statusCode());
        assertEquals(22, json(module).get("children").size());
        assertEquals("fool-first-step", json(module).get("children").get(0).get("id").asText());
        var lesson = get("/api/v1/lessons/fool-first-step");
        assertEquals(200, lesson.statusCode());
        assertEquals("AVAILABLE", json(lesson).get("status").asText());
        assertEquals(20, json(lesson).get("steps").size());
        assertEquals(4, json(lesson).get("contentVersion").asInt());
        assertEquals("major-00-fool", json(lesson).get("steps").get(1).get("cardId").asText());
        assertFalse(json(lesson).get("steps").get(1).has("imagePath"));
        assertFalse(lesson.body().contains("expectedOptionId"));
        assertFalse(lesson.body().contains("assessments"));
        assertFalse(lesson.body().contains("expectedCategoryId"));
        assertFalse(json(lesson).get("steps").get(3).has("feedback"));
    }

    @Test
    void statelessEvaluationAndConsistentErrors() throws Exception {
        for (String option : java.util.List.of("reference-first", "small-experiment", "strict-routine", "complete-confidence")) {
            var response = evaluate("{\"contentVersion\":4,\"selectedOptionId\":\"" + option + "\"}");
            assertEquals(200, response.statusCode());
            assertEquals(option.equals("small-experiment"), json(response).get("correct").asBoolean());
            assertFalse(json(response).get("selectedOptionFeedback").asText().isBlank());
            assertEquals("small-experiment", json(response).get("expectedOptionId").asText());
        }
        var invalid = evaluate("{\"contentVersion\":4,\"selectedOptionId\":\"invalid\"}");
        assertEquals(400, invalid.statusCode());
        assertEquals("INVALID_OPTION", json(invalid).get("code").asText());
        var outdated = evaluate("{\"contentVersion\":1,\"selectedOptionId\":\"small-experiment\"}");
        assertEquals(409, outdated.statusCode());
        assertEquals("CONTENT_VERSION_MISMATCH", json(outdated).get("code").asText());
        var missing = get("/api/v1/lessons/missing");
        assertEquals(404, missing.statusCode());
        assertEquals("LESSON_NOT_FOUND", json(missing).get("code").asText());
        assertFalse(missing.body().contains("stackTrace"));
    }
}
