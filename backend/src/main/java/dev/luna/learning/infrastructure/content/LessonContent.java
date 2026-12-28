package dev.luna.learning.infrastructure.content;

import com.fasterxml.jackson.databind.ObjectMapper;
import dev.luna.learning.domain.Lesson;
import jakarta.enterprise.context.ApplicationScoped;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@ApplicationScoped
public class LessonContent {
    public static final int CONTENT_VERSION = 4;
    public record ItemAssessment(String expectedCategoryId, Map<String, String> feedback) {}
    public record Assessment(String expectedOptionId, String explanation, Map<String, String> feedback,
                             Map<String, ItemAssessment> items) {}
    public record Document(Lesson lesson, Map<String, Assessment> assessments) {}
    public static final String FIRST_STEPS = "tarot-foundations";
    public static final String MAJOR_ARCANA = "major-arcana";
    public static final String WANDS = "wands";
    public static final String CUPS = "cups";
    public static final String SWORDS = "swords";
    public static final String PENTACLES = "pentacles";
    private static final List<String> WANDS_LESSON_IDS = List.of(
            "wands-ace-first-attempt", "wands-two-comparing-directions",
            "wands-three-following-up", "wands-four-recognizing-a-milestone",
            "wands-five-comparing-proposals", "wands-six-scoping-recognition",
            "wands-seven-defending-a-criterion", "wands-eight-ordering-actions",
            "wands-nine-sustaining-effort", "wands-ten-redistributing-the-load",
            "wands-page-exploring-a-question", "wands-knight-calibrating-the-pace",
            "wands-queen-opening-participation", "wands-king-delegating-decisions");
    private static final List<String> CUPS_LESSON_IDS = List.of(
            "cups-ace-making-room-for-a-response", "cups-two-making-a-mutual-agreement",
            "cups-three-sharing-an-experience", "cups-four-considering-an-offer",
            "cups-five-naming-loss-and-what-remains", "cups-six-adapting-a-remembered-practice",
            "cups-seven-checking-possibilities", "cups-eight-deciding-whether-to-continue",
            "cups-nine-naming-what-satisfied", "cups-ten-making-room-for-different-experiences",
            "cups-page-experimenting-with-surprise", "cups-knight-making-room-for-an-answer",
            "cups-queen-checking-understanding", "cups-king-owning-a-decision");
    private static final List<String> SWORDS_LESSON_IDS = List.of(
            "swords-ace-framing-a-question", "swords-two-keeping-a-decision-open",
            "swords-three-naming-the-impact", "swords-four-pausing-the-effort",
            "swords-five-naming-the-cost-of-a-dispute", "swords-six-organizing-a-transition",
            "swords-seven-sharing-what-affects-an-agreement", "swords-eight-checking-a-possible-barrier",
            "swords-nine-separating-fact-from-fear", "swords-ten-closing-an-attempt", "swords-page-checking-the-source",
            "swords-knight-giving-a-timely-notice", "swords-queen-giving-usable-feedback", "swords-king-explaining-a-decision");
    private static final List<String> PENTACLES_LESSON_IDS = List.of(
            "pentacles-ace-testing-an-available-resource", "pentacles-two-reorganizing-demands",
            "pentacles-three-fitting-contributions-together", "pentacles-four-using-a-reserve",
            "pentacles-five-removing-an-access-barrier", "pentacles-six-offering-help-with-boundaries",
            "pentacles-seven-deciding-when-to-reassess", "pentacles-eight-refining-a-skill",
            "pentacles-nine-choosing-with-autonomy", "pentacles-ten-passing-on-a-practice",
            "pentacles-page-preparing-a-first-attempt", "pentacles-knight-maintaining-an-adaptable-routine",
            "pentacles-queen-making-care-usable", "pentacles-king-managing-a-shared-resource");
    private record Metadata(int version, int stepCount, String cardId, String moduleId) {
        Metadata(int version, int stepCount, String cardId) {
            this(version, stepCount, cardId, MAJOR_ARCANA);
        }
    }
    private static final String FOOL = "fool-first-step";
    private static final String MAGICIAN = "magician-intention-to-action";
    private static final Map<String, Metadata> METADATA = Map.ofEntries(
            Map.entry(FOOL, new Metadata(CONTENT_VERSION, 20, "major-00-fool")),
            Map.entry(MAGICIAN, new Metadata(1, 16, "major-01-magician")),
            Map.entry("high-priestess-before-the-silence", new Metadata(1, 15, "major-02-high-priestess")),
            Map.entry("empress-conditions-for-growth", new Metadata(1, 15, "major-03-empress")),
            Map.entry("emperor-purpose-of-structure", new Metadata(1, 15, "major-04-emperor")),
            Map.entry("hierophant-learning-from-tradition", new Metadata(1, 15, "major-05-hierophant")),
            Map.entry("lovers-choosing-what-matters", new Metadata(1, 15, "major-06-lovers")),
            Map.entry("chariot-keeping-direction", new Metadata(1, 15, "major-07-chariot")),
            Map.entry("strength-measured-firmness", new Metadata(1, 15, "major-08-strength")),
            Map.entry("hermit-light-for-the-next-step", new Metadata(1, 15, "major-09-hermit")),
            Map.entry("wheel-of-fortune-adapting-to-change", new Metadata(1, 15, "major-10-wheel-of-fortune")),
            Map.entry("justice-criteria-for-decisions", new Metadata(1, 15, "major-11-justice")),
            Map.entry("hanged-man-purposeful-pause", new Metadata(1, 15, "major-12-hanged-man")),
            Map.entry("death-naming-what-ended", new Metadata(1, 15, "major-13-death")),
            Map.entry("temperance-adjusting-the-mix", new Metadata(1, 15, "major-14-temperance")),
            Map.entry("devil-benefits-and-costs", new Metadata(1, 15, "major-15-devil")),
            Map.entry("tower-what-the-rupture-revealed", new Metadata(1, 15, "major-16-tower")),
            Map.entry("star-caring-for-hope", new Metadata(1, 15, "major-17-star")),
            Map.entry("moon-walking-through-uncertainty", new Metadata(1, 15, "major-18-moon")),
            Map.entry("sun-sharing-clarity", new Metadata(1, 15, "major-19-sun")),
            Map.entry("judgement-reconsidering-without-condemnation", new Metadata(1, 15, "major-20-judgement")),
            Map.entry("world-closing-without-perfection", new Metadata(1, 15, "major-21-world")),
            Map.entry("first-steps-deck", new Metadata(1, 8, "major-00-fool", FIRST_STEPS)),
            Map.entry("first-steps-image", new Metadata(1, 8, "major-00-fool", FIRST_STEPS)),
            Map.entry("first-steps-reading", new Metadata(1, 8, "major-00-fool", FIRST_STEPS)),
            Map.entry(WANDS_LESSON_IDS.get(0), new Metadata(1, 15, "wands-ace", WANDS)),
            Map.entry(WANDS_LESSON_IDS.get(1), new Metadata(1, 15, "wands-two", WANDS)),
            Map.entry(WANDS_LESSON_IDS.get(2), new Metadata(1, 15, "wands-three", WANDS)),
            Map.entry(WANDS_LESSON_IDS.get(3), new Metadata(1, 15, "wands-four", WANDS)),
            Map.entry(WANDS_LESSON_IDS.get(4), new Metadata(1, 15, "wands-five", WANDS)),
            Map.entry(WANDS_LESSON_IDS.get(5), new Metadata(1, 15, "wands-six", WANDS)),
            Map.entry(WANDS_LESSON_IDS.get(6), new Metadata(1, 15, "wands-seven", WANDS)),
            Map.entry(WANDS_LESSON_IDS.get(7), new Metadata(1, 15, "wands-eight", WANDS)),
            Map.entry(WANDS_LESSON_IDS.get(8), new Metadata(1, 15, "wands-nine", WANDS)),
            Map.entry(WANDS_LESSON_IDS.get(9), new Metadata(1, 15, "wands-ten", WANDS)),
            Map.entry(WANDS_LESSON_IDS.get(10), new Metadata(1, 15, "wands-page", WANDS)),
            Map.entry(WANDS_LESSON_IDS.get(11), new Metadata(1, 15, "wands-knight", WANDS)),
            Map.entry(WANDS_LESSON_IDS.get(12), new Metadata(1, 15, "wands-queen", WANDS)),
            Map.entry(WANDS_LESSON_IDS.get(13), new Metadata(1, 15, "wands-king", WANDS)),
            Map.entry(CUPS_LESSON_IDS.get(0), new Metadata(1, 15, "cups-ace", CUPS)),
            Map.entry(CUPS_LESSON_IDS.get(1), new Metadata(1, 15, "cups-two", CUPS)),
            Map.entry(CUPS_LESSON_IDS.get(2), new Metadata(1, 15, "cups-three", CUPS)),
            Map.entry(CUPS_LESSON_IDS.get(3), new Metadata(1, 15, "cups-four", CUPS)),
            Map.entry(CUPS_LESSON_IDS.get(4), new Metadata(1, 15, "cups-five", CUPS)),
            Map.entry(CUPS_LESSON_IDS.get(5), new Metadata(1, 15, "cups-six", CUPS)),
            Map.entry(CUPS_LESSON_IDS.get(6), new Metadata(1, 15, "cups-seven", CUPS)),
            Map.entry(CUPS_LESSON_IDS.get(7), new Metadata(1, 15, "cups-eight", CUPS)),
            Map.entry(CUPS_LESSON_IDS.get(8), new Metadata(1, 15, "cups-nine", CUPS)),
            Map.entry(CUPS_LESSON_IDS.get(9), new Metadata(1, 15, "cups-ten", CUPS)),
            Map.entry(CUPS_LESSON_IDS.get(10), new Metadata(1, 15, "cups-page", CUPS)),
            Map.entry(CUPS_LESSON_IDS.get(11), new Metadata(1, 15, "cups-knight", CUPS)),
            Map.entry(CUPS_LESSON_IDS.get(12), new Metadata(1, 15, "cups-queen", CUPS)),
            Map.entry(CUPS_LESSON_IDS.get(13), new Metadata(1, 15, "cups-king", CUPS)),
            Map.entry(SWORDS_LESSON_IDS.get(0), new Metadata(1, 15, "swords-ace", SWORDS)),
            Map.entry(SWORDS_LESSON_IDS.get(1), new Metadata(1, 15, "swords-two", SWORDS)),
            Map.entry(SWORDS_LESSON_IDS.get(2), new Metadata(1, 15, "swords-three", SWORDS)),
            Map.entry(SWORDS_LESSON_IDS.get(3), new Metadata(1, 15, "swords-four", SWORDS)),
            Map.entry(SWORDS_LESSON_IDS.get(4), new Metadata(1, 15, "swords-five", SWORDS)),
            Map.entry(SWORDS_LESSON_IDS.get(5), new Metadata(1, 15, "swords-six", SWORDS)),
            Map.entry(SWORDS_LESSON_IDS.get(6), new Metadata(1, 15, "swords-seven", SWORDS)),
            Map.entry(SWORDS_LESSON_IDS.get(7), new Metadata(1, 15, "swords-eight", SWORDS)),
            Map.entry(SWORDS_LESSON_IDS.get(8), new Metadata(1, 15, "swords-nine", SWORDS)),
            Map.entry(SWORDS_LESSON_IDS.get(9), new Metadata(1, 15, "swords-ten", SWORDS)),
            Map.entry(SWORDS_LESSON_IDS.get(10), new Metadata(1, 15, "swords-page", SWORDS)),
            Map.entry(SWORDS_LESSON_IDS.get(11), new Metadata(1, 15, "swords-knight", SWORDS)),
            Map.entry(SWORDS_LESSON_IDS.get(12), new Metadata(1, 15, "swords-queen", SWORDS)),
            Map.entry(SWORDS_LESSON_IDS.get(13), new Metadata(1, 15, "swords-king", SWORDS)),
            Map.entry(PENTACLES_LESSON_IDS.get(0), new Metadata(1, 15, "pentacles-ace", PENTACLES)),
            Map.entry(PENTACLES_LESSON_IDS.get(1), new Metadata(1, 15, "pentacles-two", PENTACLES)),
            Map.entry(PENTACLES_LESSON_IDS.get(2), new Metadata(1, 15, "pentacles-three", PENTACLES)),
            Map.entry(PENTACLES_LESSON_IDS.get(3), new Metadata(1, 15, "pentacles-four", PENTACLES)),
            Map.entry(PENTACLES_LESSON_IDS.get(4), new Metadata(1, 15, "pentacles-five", PENTACLES)),
            Map.entry(PENTACLES_LESSON_IDS.get(5), new Metadata(1, 15, "pentacles-six", PENTACLES)),
            Map.entry(PENTACLES_LESSON_IDS.get(6), new Metadata(1, 15, "pentacles-seven", PENTACLES)),
            Map.entry(PENTACLES_LESSON_IDS.get(7), new Metadata(1, 15, "pentacles-eight", PENTACLES)),
            Map.entry(PENTACLES_LESSON_IDS.get(8), new Metadata(1, 15, "pentacles-nine", PENTACLES)),
            Map.entry(PENTACLES_LESSON_IDS.get(9), new Metadata(1, 15, "pentacles-ten", PENTACLES)),
            Map.entry(PENTACLES_LESSON_IDS.get(10), new Metadata(1, 15, "pentacles-page", PENTACLES)),
            Map.entry(PENTACLES_LESSON_IDS.get(11), new Metadata(1, 15, "pentacles-knight", PENTACLES)),
            Map.entry(PENTACLES_LESSON_IDS.get(12), new Metadata(1, 15, "pentacles-queen", PENTACLES)),
            Map.entry(PENTACLES_LESSON_IDS.get(13), new Metadata(1, 15, "pentacles-king", PENTACLES)));
    private final Map<String, Document> documents;

    public LessonContent(ObjectMapper mapper) {
        documents = new LinkedHashMap<>();
        METADATA.entrySet().stream().sorted(java.util.Comparator
                        .comparing((Map.Entry<String, Metadata> entry) -> entry.getValue().cardId())
                        .thenComparing(Map.Entry::getKey))
                .forEach(entry -> documents.put(entry.getKey(), load(mapper, entry.getKey())));
    }

    private static Document load(ObjectMapper mapper, String id) {
        try (var stream = LessonContent.class.getResourceAsStream("/content/tarot/" + id + ".v1.json")) {
            if (stream == null) throw new IllegalStateException("Missing lesson content");
            var document = mapper.readValue(stream, Document.class);
            validate(document);
            if (!id.equals(document.lesson().id())) throw new IllegalStateException("Unexpected lesson ID");
            return document;
        } catch (Exception exception) {
            throw new IllegalStateException("Invalid lesson content: " + id, exception);
        }
    }

    public Document document() { return document(FOOL); }
    public Document document(String id) { return documents.get(id); }
    public List<Lesson> lessons(String moduleId) {
        if (WANDS.equals(moduleId)) return WANDS_LESSON_IDS.stream().map(id -> document(id).lesson()).toList();
        if (CUPS.equals(moduleId)) return CUPS_LESSON_IDS.stream().map(id -> document(id).lesson()).toList();
        if (SWORDS.equals(moduleId)) return SWORDS_LESSON_IDS.stream().map(id -> document(id).lesson()).toList();
        if (PENTACLES.equals(moduleId)) return PENTACLES_LESSON_IDS.stream().map(id -> document(id).lesson()).toList();
        return documents.entrySet().stream().filter(entry -> METADATA.get(entry.getKey()).moduleId().equals(moduleId))
                .map(entry -> entry.getValue().lesson()).toList();
    }

    private static java.util.Set<String> optionIds(java.util.List<Lesson.Option> options) {
        if (options == null || options.isEmpty()) throw new IllegalStateException("Missing options");
        var ids = new HashSet<String>();
        for (var option : options)
            if (option == null || option.id() == null || option.id().isBlank() || !ids.add(option.id())
                    || option.label() == null || option.label().isBlank())
                throw new IllegalStateException("Invalid options");
        return ids;
    }

    public static void validate(Document document) {
        if (document == null || document.lesson() == null || document.assessments() == null)
            throw new IllegalStateException("Missing document fields");
        var lesson = document.lesson();
        var metadata = lesson.id() == null ? null : METADATA.get(lesson.id());
        boolean introductory = metadata != null && FIRST_STEPS.equals(metadata.moduleId());
        boolean editorialBatch = metadata != null && (metadata.stepCount() == 15 || introductory);
        if (metadata == null || lesson.contentVersion() != metadata.version()
                || !"AVAILABLE".equals(lesson.status()) || lesson.title() == null
                || lesson.objectives() == null || lesson.objectives().isEmpty()
                || (introductory && (lesson.description() == null || lesson.description().isBlank()))
                || lesson.steps() == null || lesson.steps().size() != metadata.stepCount()
                || (!FOOL.equals(lesson.id()) && (lesson.completionMessage() == null || lesson.completionMessage().isBlank())))
            throw new IllegalStateException("Invalid lesson metadata");
        var ids = new HashSet<String>();
        var assessed = new HashSet<String>();
        for (var step : lesson.steps()) {
            if (step == null || step.id() == null || step.id().isBlank() || !ids.add(step.id()) || step.title() == null
                    || (step.lume() == null ? !editorialBatch : step.lume().message() == null || step.lume().mood() == null))
                throw new IllegalStateException("Invalid step");
            if (step instanceof Lesson.Explanation explanation) {
                if (explanation.paragraphs() == null || explanation.paragraphs().isEmpty() || explanation.cta() == null)
                    throw new IllegalStateException("Invalid explanation");
            } else if (step instanceof Lesson.Observation observation) {
                var options = new HashSet<String>();
                if (!metadata.cardId().equals(observation.cardId()) || observation.imageAlt() == null
                        || observation.options() == null || observation.options().isEmpty())
                    throw new IllegalStateException("Invalid observation");
                for (var option : observation.options())
                    if (option == null || option.id() == null || option.id().isBlank() || !options.add(option.id()) || option.label() == null || option.feedback() == null)
                        throw new IllegalStateException("Invalid observation option");
            } else if (step instanceof Lesson.Exploration exploration) {
                if (!metadata.cardId().equals(exploration.cardId()) || exploration.imageAlt() == null
                        || exploration.paragraphs() == null || exploration.paragraphs().isEmpty()
                        || exploration.symbols() == null || exploration.symbols().isEmpty())
                    throw new IllegalStateException("Invalid exploration");
                var symbols = new HashSet<String>();
                for (var symbol : exploration.symbols())
                    if (symbol == null || symbol.id() == null || symbol.id().isBlank() || !symbols.add(symbol.id())
                            || symbol.label() == null || symbol.observation() == null || symbol.interpretation() == null)
                        throw new IllegalStateException("Invalid symbol");
            } else if (step instanceof Lesson.Study study) {
                if (study.paragraphs() == null || study.blocks() == null || study.cta() == null
                        || study.cta().isBlank() || study.cardMode() == null
                        || !java.util.Set.of("none", "visible", "reveal", "rotate").contains(study.cardMode())
                        || (!study.cardMode().equals("none") && (!metadata.cardId().equals(study.cardId()) || study.imageAlt() == null))
                        || (study.cardMode().equals("reveal") && (study.afterReveal() == null || study.afterReveal().isEmpty())))
                    throw new IllegalStateException("Invalid study activity");
                for (var block : study.blocks())
                    if (block == null || (block.label() == null ? !editorialBatch || block.collapsible() : block.label().isBlank())
                            || block.paragraphs() == null || block.paragraphs().isEmpty())
                        throw new IllegalStateException("Invalid study block");
            } else if (step instanceof Lesson.Classification classification) {
                var items = optionIds(classification.items());
                var categories = optionIds(classification.categories());
                var assessment = document.assessments().get(step.id());
                if ((!editorialBatch && classification.instruction() == null) || categories.size() < 2 || assessment == null
                        || assessment.items() == null || !items.equals(assessment.items().keySet())
                        || assessment.expectedOptionId() != null || assessment.feedback() != null)
                    throw new IllegalStateException("Invalid classification assessment");
                for (var item : assessment.items().values())
                    if (item == null || !categories.contains(item.expectedCategoryId()) || item.feedback() == null
                            || !categories.equals(item.feedback().keySet())
                            || item.feedback().values().stream().anyMatch(value -> value == null || value.isBlank()))
                        throw new IllegalStateException("Invalid item assessment");
                assessed.add(step.id());
            } else if (step instanceof Lesson.SingleChoice choice) {
                var options = new HashSet<String>();
                if (choice.question() == null || choice.options() == null || choice.options().size() < 2)
                    throw new IllegalStateException("Invalid choice");
                for (var option : choice.options())
                    if (option == null || option.id() == null || option.id().isBlank() || !options.add(option.id()) || option.label() == null)
                        throw new IllegalStateException("Invalid choice option");
                var assessment = document.assessments().get(step.id());
                if (assessment == null || assessment.items() != null || (!editorialBatch && assessment.explanation() == null) || assessment.feedback() == null
                        || !options.contains(assessment.expectedOptionId())
                        || !options.equals(assessment.feedback().keySet())
                        || assessment.feedback().values().stream().anyMatch(value -> value == null || value.isBlank()))
                    throw new IllegalStateException("Invalid assessment");
                assessed.add(step.id());
            }
        }
        if (!assessed.equals(document.assessments().keySet())) throw new IllegalStateException("Orphan assessment");
        if (lesson.paths() == null || lesson.paths().size() != 4)
            throw new IllegalStateException("Invalid learning paths");
        var pathIds = new HashSet<String>();
        for (var path : lesson.paths())
            if (path == null || path.id() == null || !pathIds.add(path.id()) || path.title() == null
                    || path.title().isBlank() || path.stepIds() == null || path.stepIds().isEmpty())
                throw new IllegalStateException("Invalid learning path");
        if (!lesson.paths().stream().flatMap(path -> path.stepIds().stream()).toList()
                .equals(lesson.steps().stream().map(step -> step.id()).toList()))
            throw new IllegalStateException("Paths must partition the ordered steps");
    }
}
