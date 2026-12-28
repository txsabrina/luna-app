package dev.luna.learning.infrastructure.rest;

import com.fasterxml.jackson.annotation.JsonInclude;
import dev.luna.learning.application.LearningService;
import dev.luna.learning.domain.Lesson;
import static dev.luna.learning.infrastructure.content.LessonContent.CUPS;
import static dev.luna.learning.infrastructure.content.LessonContent.FIRST_STEPS;
import static dev.luna.learning.infrastructure.content.LessonContent.MAJOR_ARCANA;
import static dev.luna.learning.infrastructure.content.LessonContent.PENTACLES;
import static dev.luna.learning.infrastructure.content.LessonContent.SWORDS;
import static dev.luna.learning.infrastructure.content.LessonContent.WANDS;
import jakarta.ws.rs.*;
import jakarta.ws.rs.core.MediaType;
import java.util.List;

@Path("/api/v1")
@Produces(MediaType.APPLICATION_JSON)
@Consumes(MediaType.APPLICATION_JSON)
public class LearningResource {
    public record Link(String id, String title, String status,
                       @JsonInclude(JsonInclude.Include.NON_NULL) String description) {}
    public record Navigation(String id, String title, String status, String parentId, List<Link> children) {}
    public record EvaluationRequest(Integer contentVersion, String selectedOptionId) {}
    private final LearningService service;
    public LearningResource(LearningService service) { this.service = service; }

    @GET @Path("/courses/{id}")
    public Navigation course(@PathParam("id") String id) {
        if (!"tarot-cards-foundations".equals(id)) throw missing();
        return new Navigation(id, "Cartas e fundamentos", "PREVIEW", "tarot",
                List.of(new Link(FIRST_STEPS, "Primeiros passos", "AVAILABLE", null),
                        new Link(MAJOR_ARCANA, "Arcanos Maiores", "PREVIEW", null),
                        new Link(WANDS, "Paus", "PREVIEW", null),
                        new Link(CUPS, "Copas", "PREVIEW", null),
                        new Link(SWORDS, "Espadas", "PREVIEW", null),
                        new Link(PENTACLES, "Ouros", "PREVIEW", null)));
    }

    @GET @Path("/modules/{id}")
    public Navigation module(@PathParam("id") String id) {
        if (FIRST_STEPS.equals(id)) return new Navigation(id, "Primeiros passos", "AVAILABLE", "tarot-cards-foundations",
                lessonLinks(id));
        if (MAJOR_ARCANA.equals(id)) return new Navigation(id, "Arcanos Maiores", "PREVIEW", "tarot-cards-foundations",
                lessonLinks(id));
        if (WANDS.equals(id)) return new Navigation(id, "Paus", "PREVIEW", "tarot-cards-foundations", lessonLinks(id));
        if (CUPS.equals(id)) return new Navigation(id, "Copas", "PREVIEW", "tarot-cards-foundations", lessonLinks(id));
        if (SWORDS.equals(id)) return new Navigation(id, "Espadas", "PREVIEW", "tarot-cards-foundations", lessonLinks(id));
        if (PENTACLES.equals(id)) return new Navigation(id, "Ouros", "PREVIEW", "tarot-cards-foundations", lessonLinks(id));
        throw missing();
    }

    private List<Link> lessonLinks(String moduleId) {
        return service.lessons(moduleId).stream()
                .map(lesson -> new Link(lesson.id(), lesson.title(), lesson.status(), lesson.description())).toList();
    }

    @GET @Path("/lessons/{id}")
    public Lesson lesson(@PathParam("id") String id) { return service.lesson(id); }

    @POST @Path("/lessons/{lessonId}/steps/{stepId}/evaluate")
    public LearningService.Evaluation evaluate(@PathParam("lessonId") String lessonId,
                                               @PathParam("stepId") String stepId,
                                               EvaluationRequest request) {
        if (request == null) throw new LearningService.LearningError(400, "INVALID_REQUEST", "Informe a alternativa e a versão.");
        return service.evaluate(lessonId, stepId, request.contentVersion(), request.selectedOptionId());
    }

    public record ClassificationRequest(Integer contentVersion, List<LearningService.Assignment> assignments) {}

    @POST @Path("/lessons/{lessonId}/steps/{stepId}/classify")
    public LearningService.ClassificationEvaluation classify(@PathParam("lessonId") String lessonId,
                                                             @PathParam("stepId") String stepId,
                                                             ClassificationRequest request) {
        if (request == null) throw new LearningService.LearningError(400, "INVALID_REQUEST", "Informe os itens e a versão.");
        return service.classify(lessonId, stepId, request.contentVersion(), request.assignments());
    }

    private LearningService.LearningError missing() {
        return new LearningService.LearningError(404, "CONTENT_NOT_FOUND", "O conteúdo não foi encontrado.");
    }
}
