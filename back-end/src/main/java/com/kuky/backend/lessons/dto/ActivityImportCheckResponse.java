package com.kuky.backend.lessons.dto;

import java.util.List;

/** Spec 090: the dry run's answer — no problems means the document can be imported. */
public record ActivityImportCheckResponse(List<ImportProblem> problems, int blockCount) {}
