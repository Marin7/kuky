package com.kuky.backend.config;

import com.kuky.backend.auth.exception.AccountNotActivatedException;
import com.kuky.backend.auth.exception.AuthException;
import com.kuky.backend.auth.exception.DuplicateEmailException;
import com.kuky.backend.auth.exception.DuplicateUsernameException;
import com.kuky.backend.auth.exception.InterestsAccessDeniedException;
import com.kuky.backend.auth.exception.InvalidInterestsException;
import com.kuky.backend.auth.exception.InvalidTimezoneException;
import com.kuky.backend.auth.exception.InvalidTokenException;
import com.kuky.backend.auth.exception.RateLimitException;
import com.kuky.backend.admin.exception.StudentNotFoundException;
import com.kuky.backend.admin.exception.UserNotFoundException;
import com.kuky.backend.learning.exception.AlreadyReviewedException;
import com.kuky.backend.learning.exception.AssignmentNotFoundException;
import com.kuky.backend.learning.exception.HomeworkUpdatedException;
import com.kuky.backend.learning.exception.InvalidAudioException;
import com.kuky.backend.learning.exception.NotSubmittedException;
import com.kuky.backend.learning.exception.SubmissionNotAllowedException;
import com.kuky.backend.learning.exception.SubmissionNotFoundException;
import com.kuky.backend.quiz.exception.QuizAlreadySubmittedException;
import com.kuky.backend.quiz.exception.QuizNotAssignedException;
import com.kuky.backend.quiz.exception.QuizNotFoundException;
import com.kuky.backend.presentations.exception.InvalidImageException;
import com.kuky.backend.presentations.exception.PresentationNotFoundException;
import com.kuky.backend.scheduling.exception.BookingNotAllowedException;
import com.kuky.backend.scheduling.exception.BookingNotFoundException;
import com.kuky.backend.scheduling.exception.MeetingProvisioningException;
import com.kuky.backend.scheduling.exception.SlotUnavailableException;
import com.kuky.backend.courses.exception.CourseNotFoundException;
import com.kuky.backend.testimonials.exception.TestimonialNotFoundException;
import com.kuky.backend.lessons.exception.DuplicateLessonTitleException;
import com.kuky.backend.lessons.exception.InvalidLessonAudioException;
import com.kuky.backend.lessons.exception.InvalidLessonAudioNameException;
import com.kuky.backend.lessons.exception.InvalidLessonImageException;
import com.kuky.backend.lessons.exception.LessonAudioInUseException;
import com.kuky.backend.lessons.exception.LessonAudioNotFoundException;
import com.kuky.backend.lessons.exception.LessonImageInUseException;
import com.kuky.backend.lessons.exception.LessonImageNotFoundException;
import com.kuky.backend.lessons.exception.LessonNotFoundException;
import com.kuky.backend.lessons.exception.LessonPageLimitException;
import com.kuky.backend.lessons.exception.LessonPageNotFoundException;
import com.kuky.backend.lessons.exception.LessonPageNotPublishedException;
import com.kuky.backend.lessons.exception.ActivityFullException;
import com.kuky.backend.lessons.exception.GroupFullException;
import com.kuky.backend.lessons.exception.PageBlockLimitException;
import com.kuky.backend.lessons.exception.PageBlockNotFoundException;
import com.kuky.backend.games.exception.DuplicateGuessWordException;
import com.kuky.backend.games.exception.GuessWordChangedException;
import com.kuky.backend.games.exception.GuessWordNotFoundException;
import com.kuky.backend.games.exception.LetterWheelChangedException;
import com.kuky.backend.games.exception.LetterWheelNotFoundException;
import com.kuky.backend.games.exception.ChoiceSortSetChangedException;
import com.kuky.backend.games.exception.ChoiceSortSetNotFoundException;
import com.kuky.backend.games.exception.OddOneOutSetChangedException;
import com.kuky.backend.games.exception.OddOneOutSetNotFoundException;
import com.kuky.backend.units.exception.DuplicateUnitTitleException;
import com.kuky.backend.units.exception.UnitHasLessonsException;
import com.kuky.backend.units.exception.UnitNotFoundException;
import org.springframework.dao.DuplicateKeyException;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.validation.FieldError;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;

import java.util.Map;

@RestControllerAdvice
public class GlobalExceptionHandler {

    @ExceptionHandler(MethodArgumentNotValidException.class)
    public ResponseEntity<Map<String, String>> handleValidation(MethodArgumentNotValidException ex) {
        String message = ex.getBindingResult().getFieldErrors().stream()
                .findFirst()
                .map(FieldError::getDefaultMessage)
                .orElse("Error de validación.");
        return ResponseEntity.badRequest()
                .body(Map.of("error", "VALIDATION_ERROR", "message", message));
    }

    /**
     * A request body that cannot be read: malformed JSON, or a value that does not fit its field (e.g.
     * an unknown enum constant such as {@code {"presentation":"GRID"}}, spec 085). Same status Spring
     * would give (400), in the house error shape.
     */
    @ExceptionHandler(HttpMessageNotReadableException.class)
    public ResponseEntity<Map<String, String>> handleUnreadable(HttpMessageNotReadableException ex) {
        return ResponseEntity.badRequest()
                .body(Map.of("error", "VALIDATION_ERROR", "message", "El cuerpo de la petición no es válido."));
    }

    /** Semantic validation failures raised by services/controllers (e.g. end before start). */
    @ExceptionHandler(IllegalArgumentException.class)
    public ResponseEntity<Map<String, String>> handleIllegalArgument(IllegalArgumentException ex) {
        return ResponseEntity.unprocessableEntity()
                .body(Map.of("error", "VALIDATION_ERROR", "message", ex.getMessage()));
    }

    /**
     * Spec 090: an activity import document with problems — the house shape plus every problem found,
     * each with its location in the document.
     */
    @ExceptionHandler(com.kuky.backend.lessons.exception.ActivityImportInvalidException.class)
    public ResponseEntity<Map<String, Object>> handleActivityImportInvalid(
            com.kuky.backend.lessons.exception.ActivityImportInvalidException ex) {
        return ResponseEntity.unprocessableEntity().body(Map.of(
                "error", "ACTIVITY_IMPORT_INVALID",
                "message", ex.getMessage(),
                "problems", ex.getProblems()));
    }

    /** All exam-zone errors carry their own status and code (specs/058-exam-registration). */
    @ExceptionHandler(com.kuky.backend.exams.exception.ExamException.class)
    public ResponseEntity<Map<String, String>> handleExam(com.kuky.backend.exams.exception.ExamException ex) {
        return ResponseEntity.status(ex.getStatus())
                .body(Map.of("error", ex.getCode(), "message", ex.getMessage()));
    }

    @ExceptionHandler(DuplicateEmailException.class)
    public ResponseEntity<Map<String, String>> handleDuplicateEmail(DuplicateEmailException ex) {
        return ResponseEntity.status(HttpStatus.CONFLICT)
                .body(Map.of("error", "EMAIL_ALREADY_EXISTS", "message", ex.getMessage()));
    }

    @ExceptionHandler(DuplicateUsernameException.class)
    public ResponseEntity<Map<String, String>> handleDuplicateUsername(DuplicateUsernameException ex) {
        return ResponseEntity.status(HttpStatus.CONFLICT)
                .body(Map.of("error", "USERNAME_ALREADY_EXISTS", "message", ex.getMessage()));
    }

    @ExceptionHandler(AccountNotActivatedException.class)
    public ResponseEntity<Map<String, String>> handleNotActivated(AccountNotActivatedException ex) {
        return ResponseEntity.status(HttpStatus.FORBIDDEN)
                .body(Map.of("error", "ACCOUNT_NOT_ACTIVATED", "message", ex.getMessage()));
    }

    @ExceptionHandler(AuthException.class)
    public ResponseEntity<Map<String, String>> handleAuth(AuthException ex) {
        return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                .body(Map.of("error", "INVALID_CREDENTIALS", "message", ex.getMessage()));
    }

    @ExceptionHandler(RateLimitException.class)
    public ResponseEntity<Map<String, String>> handleRateLimit(RateLimitException ex) {
        return ResponseEntity.status(HttpStatus.TOO_MANY_REQUESTS)
                .body(Map.of("error", "RATE_LIMIT_EXCEEDED", "message", ex.getMessage()));
    }

    @ExceptionHandler(InvalidTimezoneException.class)
    public ResponseEntity<Map<String, String>> handleInvalidTimezone(InvalidTimezoneException ex) {
        return ResponseEntity.badRequest()
                .body(Map.of("error", "INVALID_TIMEZONE", "message", ex.getMessage()));
    }

    @ExceptionHandler(InvalidInterestsException.class)
    public ResponseEntity<Map<String, String>> handleInvalidInterests(InvalidInterestsException ex) {
        return ResponseEntity.badRequest()
                .body(Map.of("error", ex.getErrorCode(), "message", ex.getMessage()));
    }

    @ExceptionHandler(InterestsAccessDeniedException.class)
    public ResponseEntity<Map<String, String>> handleInterestsAccessDenied(InterestsAccessDeniedException ex) {
        return ResponseEntity.status(HttpStatus.FORBIDDEN)
                .body(Map.of("error", "FORBIDDEN", "message", ex.getMessage()));
    }

    @ExceptionHandler(InvalidTokenException.class)
    public ResponseEntity<Map<String, String>> handleInvalidToken(InvalidTokenException ex) {
        return ResponseEntity.badRequest()
                .body(Map.of("error", "INVALID_OR_EXPIRED_TOKEN", "message", ex.getMessage()));
    }

    // Scheduling exceptions

    @ExceptionHandler(SlotUnavailableException.class)
    public ResponseEntity<Map<String, String>> handleSlotUnavailable(SlotUnavailableException ex) {
        return ResponseEntity.status(HttpStatus.CONFLICT)
                .body(Map.of("error", "SLOT_UNAVAILABLE", "message", ex.getMessage()));
    }

    @ExceptionHandler(DuplicateKeyException.class)
    public ResponseEntity<Map<String, String>> handleDuplicateKey(DuplicateKeyException ex) {
        return ResponseEntity.status(HttpStatus.CONFLICT)
                .body(Map.of("error", "SLOT_UNAVAILABLE", "message", "Esta hora ya ha sido reservada."));
    }

    @ExceptionHandler(BookingNotAllowedException.class)
    public ResponseEntity<Map<String, String>> handleBookingNotAllowed(BookingNotAllowedException ex) {
        return switch (ex.getReason()) {
            case RANGE -> ResponseEntity.status(HttpStatus.UNPROCESSABLE_ENTITY)
                    .body(Map.of("error", "SLOT_OUT_OF_RANGE", "message", "Esta hora no está disponible para reservar."));
            case LEAD -> ResponseEntity.status(HttpStatus.UNPROCESSABLE_ENTITY)
                    .body(Map.of("error", "BOOKING_TOO_SOON", "message", "Reserva con al menos 24 horas de antelación."));
            case CUTOFF -> ResponseEntity.status(HttpStatus.UNPROCESSABLE_ENTITY)
                    .body(Map.of("error", "CANCELLATION_TOO_LATE", "message", "El plazo de cancelación ha pasado."));
            case STATE -> ResponseEntity.status(HttpStatus.CONFLICT)
                    .body(Map.of("error", "ALREADY_CANCELLED", "message", "Esta reserva ya fue cancelada."));
            case NOT_ELIGIBLE_FOR_NO_SHOW -> ResponseEntity.status(HttpStatus.UNPROCESSABLE_ENTITY)
                    .body(Map.of("error", "BOOKING_NOT_ELIGIBLE_FOR_NO_SHOW",
                            "message", "Solo se pueden marcar como no asistidas las clases confirmadas y ya finalizadas."));
            case INVALID_DURATION -> ResponseEntity.status(HttpStatus.UNPROCESSABLE_ENTITY)
                    .body(Map.of("error", "INVALID_DURATION", "message", "Duración de clase no válida."));
            case NOT_ELIGIBLE_FOR_EXTENDED -> ResponseEntity.status(HttpStatus.FORBIDDEN)
                    .body(Map.of("error", "EXTENDED_CLASS_NOT_ELIGIBLE",
                            "message", "No tienes acceso a las clases de 1 hora y media. Contacta con la profesora."));
            case COMPANION_ALREADY_ATTACHED -> ResponseEntity.status(HttpStatus.CONFLICT)
                    .body(Map.of("error", "COMPANION_ALREADY_ATTACHED",
                            "message", "Esta clase ya tiene un estudiante acompañante. Elimínalo antes de añadir otro."));
            case COMPANION_SAME_AS_BOOKING_STUDENT -> ResponseEntity.status(HttpStatus.CONFLICT)
                    .body(Map.of("error", "COMPANION_SAME_AS_BOOKING_STUDENT",
                            "message", "El estudiante ya es el titular de esta clase."));
            case COMPANION_NOT_STUDENT -> ResponseEntity.status(HttpStatus.UNPROCESSABLE_ENTITY)
                    .body(Map.of("error", "COMPANION_NOT_STUDENT",
                            "message", "Este usuario no es un estudiante activo."));
            case COMPANION_NOT_ATTACHED -> ResponseEntity.status(HttpStatus.NOT_FOUND)
                    .body(Map.of("error", "COMPANION_NOT_ATTACHED",
                            "message", "Esta clase no tiene un estudiante acompañante."));
            case BOOKING_NOT_ATTACHABLE -> ResponseEntity.status(HttpStatus.CONFLICT)
                    .body(Map.of("error", "BOOKING_NOT_ATTACHABLE",
                            "message", "Esta clase ya fue cancelada o ya ha tenido lugar."));
            case NOT_A_STUDENT -> ResponseEntity.status(HttpStatus.UNPROCESSABLE_ENTITY)
                    .body(Map.of("error", "NOT_A_STUDENT",
                            "message", "Este usuario no es un estudiante activo."));
        };
    }

    @ExceptionHandler(MeetingProvisioningException.class)
    public ResponseEntity<Map<String, String>> handleMeetingProvisioning(MeetingProvisioningException ex) {
        return ResponseEntity.status(HttpStatus.BAD_GATEWAY)
                .body(Map.of("error", "MEETING_PROVISIONING_FAILED", "message", ex.getMessage()));
    }

    @ExceptionHandler(BookingNotFoundException.class)
    public ResponseEntity<Map<String, String>> handleBookingNotFound(BookingNotFoundException ex) {
        return ResponseEntity.status(HttpStatus.NOT_FOUND)
                .body(Map.of("error", "BOOKING_NOT_FOUND", "message", ex.getMessage()));
    }

    // Learning exceptions

    @ExceptionHandler(AssignmentNotFoundException.class)
    public ResponseEntity<Map<String, String>> handleAssignmentNotFound(AssignmentNotFoundException ex) {
        return ResponseEntity.status(HttpStatus.NOT_FOUND)
                .body(Map.of("error", "ASSIGNMENT_NOT_FOUND", "message", ex.getMessage()));
    }

    @ExceptionHandler(HomeworkUpdatedException.class)
    public ResponseEntity<Map<String, String>> handleHomeworkUpdated(HomeworkUpdatedException ex) {
        return ResponseEntity.status(HttpStatus.CONFLICT)
                .body(Map.of("error", "HOMEWORK_UPDATED", "message", ex.getMessage()));
    }

    @ExceptionHandler(SubmissionNotAllowedException.class)
    public ResponseEntity<Map<String, String>> handleSubmissionNotAllowed(SubmissionNotAllowedException ex) {
        return ResponseEntity.status(ex.getStatus())
                .body(Map.of("error", "SUBMISSION_NOT_ALLOWED", "message", ex.getMessage()));
    }

    @ExceptionHandler(SubmissionNotFoundException.class)
    public ResponseEntity<Map<String, String>> handleSubmissionNotFound(SubmissionNotFoundException ex) {
        return ResponseEntity.status(HttpStatus.NOT_FOUND)
                .body(Map.of("error", "SUBMISSION_NOT_FOUND", "message", ex.getMessage()));
    }

    @ExceptionHandler(AlreadyReviewedException.class)
    public ResponseEntity<Map<String, String>> handleAlreadyReviewed(AlreadyReviewedException ex) {
        return ResponseEntity.status(HttpStatus.CONFLICT)
                .body(Map.of("error", "ALREADY_REVIEWED", "message", ex.getMessage()));
    }

    @ExceptionHandler(NotSubmittedException.class)
    public ResponseEntity<Map<String, String>> handleNotSubmitted(NotSubmittedException ex) {
        return ResponseEntity.status(HttpStatus.CONFLICT)
                .body(Map.of("error", "NOT_SUBMITTED", "message", ex.getMessage()));
    }

    // Admin / backoffice exceptions

    @ExceptionHandler(StudentNotFoundException.class)
    public ResponseEntity<Map<String, String>> handleStudentNotFound(StudentNotFoundException ex) {
        return ResponseEntity.status(HttpStatus.NOT_FOUND)
                .body(Map.of("error", "STUDENT_NOT_FOUND", "message", ex.getMessage()));
    }

    @ExceptionHandler(UserNotFoundException.class)
    public ResponseEntity<Map<String, String>> handleUserNotFound(UserNotFoundException ex) {
        return ResponseEntity.status(HttpStatus.NOT_FOUND)
                .body(Map.of("error", "USER_NOT_FOUND", "message", ex.getMessage()));
    }

    @ExceptionHandler(PresentationNotFoundException.class)
    public ResponseEntity<Map<String, String>> handlePresentationNotFound(PresentationNotFoundException ex) {
        return ResponseEntity.status(HttpStatus.NOT_FOUND)
                .body(Map.of("error", "PRESENTATION_NOT_FOUND", "message", ex.getMessage()));
    }

    @ExceptionHandler(InvalidImageException.class)
    public ResponseEntity<Map<String, String>> handleInvalidImage(InvalidImageException ex) {
        return ResponseEntity.unprocessableEntity()
                .body(Map.of("error", "INVALID_IMAGE", "message", ex.getMessage()));
    }

    @ExceptionHandler(InvalidAudioException.class)
    public ResponseEntity<Map<String, String>> handleInvalidAudio(InvalidAudioException ex) {
        return ResponseEntity.unprocessableEntity()
                .body(Map.of("error", "INVALID_AUDIO", "message", ex.getMessage()));
    }

    @ExceptionHandler(QuizNotFoundException.class)
    public ResponseEntity<Map<String, String>> handleQuizNotFound(QuizNotFoundException ex) {
        return ResponseEntity.status(HttpStatus.NOT_FOUND)
                .body(Map.of("error", "QUIZ_NOT_FOUND", "message", ex.getMessage()));
    }

    @ExceptionHandler(QuizNotAssignedException.class)
    public ResponseEntity<Map<String, String>> handleQuizNotAssigned(QuizNotAssignedException ex) {
        return ResponseEntity.status(HttpStatus.FORBIDDEN)
                .body(Map.of("error", "QUIZ_NOT_ASSIGNED", "message", ex.getMessage()));
    }

    @ExceptionHandler(QuizAlreadySubmittedException.class)
    public ResponseEntity<Map<String, String>> handleQuizAlreadySubmitted(QuizAlreadySubmittedException ex) {
        return ResponseEntity.status(HttpStatus.CONFLICT)
                .body(Map.of("error", "QUIZ_ALREADY_SUBMITTED", "message", ex.getMessage()));
    }

    // Testimonials exceptions

    @ExceptionHandler(TestimonialNotFoundException.class)
    public ResponseEntity<Map<String, String>> handleTestimonialNotFound(TestimonialNotFoundException ex) {
        return ResponseEntity.status(HttpStatus.NOT_FOUND)
                .body(Map.of("error", "TESTIMONIAL_NOT_FOUND", "message", ex.getMessage()));
    }

    // Courses exceptions

    @ExceptionHandler(CourseNotFoundException.class)
    public ResponseEntity<Map<String, String>> handleCourseNotFound(CourseNotFoundException ex) {
        return ResponseEntity.status(HttpStatus.NOT_FOUND)
                .body(Map.of("error", "COURSE_NOT_FOUND", "message", ex.getMessage()));
    }

    @ExceptionHandler(GuessWordNotFoundException.class)
    public ResponseEntity<Map<String, String>> handleGuessWordNotFound(GuessWordNotFoundException ex) {
        return ResponseEntity.status(HttpStatus.NOT_FOUND)
                .body(Map.of("error", "GUESS_WORD_NOT_FOUND", "message", ex.getMessage()));
    }

    @ExceptionHandler(DuplicateGuessWordException.class)
    public ResponseEntity<Map<String, String>> handleDuplicateGuessWord(DuplicateGuessWordException ex) {
        return ResponseEntity.status(HttpStatus.CONFLICT)
                .body(Map.of("error", "DUPLICATE_GUESS_WORD", "message", ex.getMessage()));
    }

    @ExceptionHandler(GuessWordChangedException.class)
    public ResponseEntity<Map<String, String>> handleGuessWordChanged(GuessWordChangedException ex) {
        return ResponseEntity.status(HttpStatus.CONFLICT)
                .body(Map.of("error", "GUESS_WORD_CHANGED", "message", ex.getMessage()));
    }

    @ExceptionHandler(LetterWheelNotFoundException.class)
    public ResponseEntity<Map<String, String>> handleLetterWheelNotFound(LetterWheelNotFoundException ex) {
        return ResponseEntity.status(HttpStatus.NOT_FOUND)
                .body(Map.of("error", "LETTER_WHEEL_NOT_FOUND", "message", ex.getMessage()));
    }

    @ExceptionHandler(LetterWheelChangedException.class)
    public ResponseEntity<Map<String, String>> handleLetterWheelChanged(LetterWheelChangedException ex) {
        return ResponseEntity.status(HttpStatus.CONFLICT)
                .body(Map.of("error", "LETTER_WHEEL_CHANGED", "message", ex.getMessage()));
    }

    @ExceptionHandler(ChoiceSortSetNotFoundException.class)
    public ResponseEntity<Map<String, String>> handleChoiceSortSetNotFound(ChoiceSortSetNotFoundException ex) {
        return ResponseEntity.status(HttpStatus.NOT_FOUND)
                .body(Map.of("error", "CHOICE_SORT_SET_NOT_FOUND", "message", ex.getMessage()));
    }

    @ExceptionHandler(ChoiceSortSetChangedException.class)
    public ResponseEntity<Map<String, String>> handleChoiceSortSetChanged(ChoiceSortSetChangedException ex) {
        return ResponseEntity.status(HttpStatus.CONFLICT)
                .body(Map.of("error", "CHOICE_SORT_SET_CHANGED", "message", ex.getMessage()));
    }

    @ExceptionHandler(OddOneOutSetNotFoundException.class)
    public ResponseEntity<Map<String, String>> handleOddOneOutSetNotFound(OddOneOutSetNotFoundException ex) {
        return ResponseEntity.status(HttpStatus.NOT_FOUND)
                .body(Map.of("error", "ODD_ONE_OUT_SET_NOT_FOUND", "message", ex.getMessage()));
    }

    @ExceptionHandler(OddOneOutSetChangedException.class)
    public ResponseEntity<Map<String, String>> handleOddOneOutSetChanged(OddOneOutSetChangedException ex) {
        return ResponseEntity.status(HttpStatus.CONFLICT)
                .body(Map.of("error", "ODD_ONE_OUT_SET_CHANGED", "message", ex.getMessage()));
    }

    @ExceptionHandler(UnitNotFoundException.class)
    public ResponseEntity<Map<String, String>> handleUnitNotFound(UnitNotFoundException ex) {
        return ResponseEntity.status(HttpStatus.NOT_FOUND)
                .body(Map.of("error", "UNIT_NOT_FOUND", "message", ex.getMessage()));
    }

    @ExceptionHandler(DuplicateUnitTitleException.class)
    public ResponseEntity<Map<String, String>> handleDuplicateUnitTitle(DuplicateUnitTitleException ex) {
        return ResponseEntity.status(HttpStatus.CONFLICT)
                .body(Map.of("error", "DUPLICATE_UNIT_TITLE", "message", ex.getMessage()));
    }

    @ExceptionHandler(LessonNotFoundException.class)
    public ResponseEntity<Map<String, String>> handleLessonNotFound(LessonNotFoundException ex) {
        return ResponseEntity.status(HttpStatus.NOT_FOUND)
                .body(Map.of("error", "LESSON_NOT_FOUND", "message", ex.getMessage()));
    }

    @ExceptionHandler(DuplicateLessonTitleException.class)
    public ResponseEntity<Map<String, String>> handleDuplicateLessonTitle(DuplicateLessonTitleException ex) {
        return ResponseEntity.status(HttpStatus.CONFLICT)
                .body(Map.of("error", "DUPLICATE_LESSON_TITLE", "message", ex.getMessage()));
    }

    @ExceptionHandler(UnitHasLessonsException.class)
    public ResponseEntity<Map<String, String>> handleUnitHasLessons(UnitHasLessonsException ex) {
        return ResponseEntity.status(HttpStatus.CONFLICT)
                .body(Map.of("error", "UNIT_HAS_LESSONS", "message", ex.getMessage()));
    }

    @ExceptionHandler(LessonPageNotFoundException.class)
    public ResponseEntity<Map<String, String>> handleLessonPageNotFound(LessonPageNotFoundException ex) {
        return ResponseEntity.status(HttpStatus.NOT_FOUND)
                .body(Map.of("error", "LESSON_PAGE_NOT_FOUND", "message", ex.getMessage()));
    }

    @ExceptionHandler(LessonPageNotPublishedException.class)
    public ResponseEntity<Map<String, String>> handleLessonPageNotPublished(
            LessonPageNotPublishedException ex) {
        return ResponseEntity.status(HttpStatus.CONFLICT)
                .body(Map.of("error", "LESSON_PAGE_NOT_PUBLISHED", "message", ex.getMessage()));
    }

    @ExceptionHandler(LessonPageLimitException.class)
    public ResponseEntity<Map<String, String>> handleLessonPageLimit(LessonPageLimitException ex) {
        return ResponseEntity.status(HttpStatus.CONFLICT)
                .body(Map.of("error", "LESSON_PAGE_LIMIT_REACHED", "message", ex.getMessage()));
    }

    @ExceptionHandler(com.kuky.backend.lessons.exception.TheoryLessonPageException.class)
    public ResponseEntity<Map<String, String>> handleTheoryLessonPage(
            com.kuky.backend.lessons.exception.TheoryLessonPageException ex) {
        return ResponseEntity.status(HttpStatus.CONFLICT)
                .body(Map.of("error", "THEORY_LESSON_SINGLE_PAGE", "message", ex.getMessage()));
    }

    @ExceptionHandler(PageBlockNotFoundException.class)
    public ResponseEntity<Map<String, String>> handlePageBlockNotFound(PageBlockNotFoundException ex) {
        return ResponseEntity.status(HttpStatus.NOT_FOUND)
                .body(Map.of("error", "LESSON_PAGE_BLOCK_NOT_FOUND", "message", ex.getMessage()));
    }

    @ExceptionHandler(LessonImageNotFoundException.class)
    public ResponseEntity<Map<String, String>> handleLessonImageNotFound(LessonImageNotFoundException ex) {
        return ResponseEntity.status(HttpStatus.NOT_FOUND)
                .body(Map.of("error", "LESSON_IMAGE_NOT_FOUND", "message", ex.getMessage()));
    }

    @ExceptionHandler(LessonImageInUseException.class)
    public ResponseEntity<Map<String, String>> handleLessonImageInUse(LessonImageInUseException ex) {
        return ResponseEntity.status(HttpStatus.CONFLICT)
                .body(Map.of("error", "LESSON_IMAGE_IN_USE", "message", ex.getMessage()));
    }

    @ExceptionHandler(InvalidLessonImageException.class)
    public ResponseEntity<Map<String, String>> handleInvalidLessonImage(InvalidLessonImageException ex) {
        return ResponseEntity.status(HttpStatus.UNPROCESSABLE_ENTITY)
                .body(Map.of("error", "INVALID_LESSON_IMAGE", "message", ex.getMessage()));
    }

    @ExceptionHandler(LessonAudioNotFoundException.class)
    public ResponseEntity<Map<String, String>> handleLessonAudioNotFound(LessonAudioNotFoundException ex) {
        return ResponseEntity.status(HttpStatus.NOT_FOUND)
                .body(Map.of("error", "LESSON_AUDIO_NOT_FOUND", "message", ex.getMessage()));
    }

    @ExceptionHandler(LessonAudioInUseException.class)
    public ResponseEntity<Map<String, String>> handleLessonAudioInUse(LessonAudioInUseException ex) {
        return ResponseEntity.status(HttpStatus.CONFLICT)
                .body(Map.of("error", "LESSON_AUDIO_IN_USE", "message", ex.getMessage()));
    }

    @ExceptionHandler(InvalidLessonAudioException.class)
    public ResponseEntity<Map<String, String>> handleInvalidLessonAudio(InvalidLessonAudioException ex) {
        return ResponseEntity.status(HttpStatus.UNPROCESSABLE_ENTITY)
                .body(Map.of("error", "INVALID_LESSON_AUDIO", "message", ex.getMessage()));
    }

    /** Same status as a bean-validation failure on the rename body (spec 081). */
    @ExceptionHandler(InvalidLessonAudioNameException.class)
    public ResponseEntity<Map<String, String>> handleInvalidLessonAudioName(InvalidLessonAudioNameException ex) {
        return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                .body(Map.of("error", "VALIDATION_ERROR", "message", ex.getMessage()));
    }

    @ExceptionHandler(PageBlockLimitException.class)
    public ResponseEntity<Map<String, String>> handlePageBlockLimit(PageBlockLimitException ex) {
        return ResponseEntity.status(HttpStatus.CONFLICT)
                .body(Map.of("error", "LESSON_PAGE_BLOCK_LIMIT_REACHED", "message", ex.getMessage()));
    }

    @ExceptionHandler(ActivityFullException.class)
    public ResponseEntity<Map<String, String>> handleActivityFull(ActivityFullException ex) {
        return ResponseEntity.status(HttpStatus.CONFLICT)
                .body(Map.of("error", "ACTIVITY_FULL", "message", ex.getMessage()));
    }

    @ExceptionHandler(GroupFullException.class)
    public ResponseEntity<Map<String, String>> handleGroupFull(GroupFullException ex) {
        return ResponseEntity.status(HttpStatus.CONFLICT)
                .body(Map.of("error", "GROUP_FULL", "message", ex.getMessage()));
    }
}
