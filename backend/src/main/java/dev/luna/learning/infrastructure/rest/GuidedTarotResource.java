package dev.luna.learning.infrastructure.rest;

import com.fasterxml.jackson.annotation.JsonInclude;
import com.fasterxml.jackson.databind.ObjectMapper;
import dev.luna.learning.application.LearningService.LearningError;
import jakarta.ws.rs.Consumes;
import jakarta.ws.rs.GET;
import jakarta.ws.rs.POST;
import jakarta.ws.rs.Path;
import jakarta.ws.rs.Produces;
import jakarta.ws.rs.core.MediaType;
import org.eclipse.microprofile.config.inject.ConfigProperty;
import org.jboss.resteasy.reactive.NoCache;

import java.io.IOException;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

@Path("/api/v1/guided/tarot")
@Produces(MediaType.APPLICATION_JSON)
@Consumes(MediaType.APPLICATION_JSON)
public class GuidedTarotResource {
    public record Option(String id, String label) {}
    public record Question(String id, String prompt, List<Option> options) {}
    public record Card(String id, String title, String description) {}
    public record Variant(String id, String title, String alt, String description, List<Question> questions,
                          @JsonInclude(JsonInclude.Include.NON_NULL) String scene,
                          @JsonInclude(JsonInclude.Include.NON_NULL) String contextQuestion,
                          @JsonInclude(JsonInclude.Include.NON_NULL) Card secondCard) {}
    public record Practice(boolean enabled, int version, String instructions, List<Variant> variants) {}
    public record Choice(String questionId, String optionId) {}
    public record Submission(String id, int version, String variant, List<Choice> choices) {}
    public record Item(String questionId, String prompt, String optionId, String selected, boolean correct, String feedback) {}
    public record Result(String id, int version, String variant, String title, List<Item> items, int total, String success) {}

    public record ScoredQuestion(String id, String prompt, List<Option> options, String expected, Map<String, String> feedback) {}
    public record ScoredVariant(String id, String title, String alt, String description, String success,
                                List<ScoredQuestion> questions, String scene, String contextQuestion, Card secondCard) {}
    public record Document(int version, String instructions, List<ScoredVariant> variants) {}

    private final Document observe;
    private final Document interpret;
    private final Document reading;
    private final boolean enabled;

    public GuidedTarotResource(ObjectMapper mapper, @ConfigProperty(name = "luna.guided-tarot.enabled", defaultValue = "true") boolean enabled) {
        this.enabled = enabled;
        observe = document(mapper, "guided-observar.v1.json");
        interpret = document(mapper, "guided-interpretar.v1.json");
        reading = document(mapper, "guided-ler-em-contexto.v1.json");
    }

    private static Document document(ObjectMapper mapper, String file) {
        try (var input = GuidedTarotResource.class.getResourceAsStream("/content/tarot/" + file)) {
            return mapper.readValue(input, Document.class);
        } catch (IOException e) {
            throw new IllegalStateException("Não foi possível ler a prática guiada.", e);
        }
    }

    @GET
    @Path("/observar")
    @NoCache
    public Practice practice() {
        return practice(observe);
    }

    @GET
    @Path("/interpretar")
    @NoCache
    public Practice interpretPractice() {
        return practice(interpret);
    }

    @GET
    @Path("/ler-em-contexto")
    @NoCache
    public Practice readingPractice() {
        return practice(reading);
    }

    private Practice practice(Document content) {
        if (!enabled) return new Practice(false, content.version(), "", List.of());
        return new Practice(true, content.version(), content.instructions(), content.variants().stream().map(v ->
                new Variant(v.id(), v.title(), v.alt(), v.description(), v.questions().stream().map(q ->
                         new Question(q.id(), q.prompt(), q.options())).toList(), v.scene(), v.contextQuestion(), v.secondCard())).toList());
    }

    @POST
    @Path("/attempts/evaluate")
    public Result evaluate(Submission submission) {
        return evaluate(submission, observe, 3);
    }

    @POST
    @Path("/interpretar/attempts/evaluate")
    public Result evaluateInterpret(Submission submission) {
        return evaluate(submission, interpret, 2);
    }

    @POST
    @Path("/ler-em-contexto/attempts/evaluate")
    public Result evaluateReading(Submission submission) {
        return evaluate(submission, reading, 2);
    }

    private Result evaluate(Submission submission, Document content, int size) {
        if (!enabled) throw new LearningError(404, "GUIDED_DISABLED", "Percurso indisponível.");
        if (submission == null || submission.id() == null || !submission.id().matches("[A-Za-z0-9-]{1,80}")
                || submission.choices() == null || submission.choices().size() != size) throw invalid(size);
        if (submission.version() != content.version()) {
            throw new LearningError(409, "GUIDED_VERSION", "A prática mudou. Abra a versão atual.");
        }
        var variant = content.variants().stream().filter(v -> v.id().equals(submission.variant())).findFirst().orElseThrow(() -> invalid(size));
        Map<String, String> choices = new HashMap<>();
        for (var choice : submission.choices()) {
            if (choice == null || choice.questionId() == null || choice.optionId() == null
                    || choices.putIfAbsent(choice.questionId(), choice.optionId()) != null) throw invalid(size);
        }
        var items = variant.questions().stream().map(q -> {
            var option = q.options().stream().filter(o -> o.id().equals(choices.get(q.id()))).findFirst().orElseThrow(() -> invalid(size));
            return new Item(q.id(), q.prompt(), option.id(), option.label(), option.id().equals(q.expected()), q.feedback().get(option.id()));
        }).toList();
        int total = (int) items.stream().filter(Item::correct).count();
        return new Result(submission.id(), content.version(), variant.id(), variant.title(), items, total, total == size ? variant.success() : null);
    }

    private static LearningError invalid(int size) {
        return new LearningError(400, "INVALID_GUIDED_ATTEMPT", "Informe uma escolha válida para cada uma das "
                + (size == 3 ? "três" : "duas") + " perguntas.");
    }
}
