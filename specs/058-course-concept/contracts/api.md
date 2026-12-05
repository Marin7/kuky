# API Contract: Courses

Read-only and public (no authentication). Errors use `{"error":"CODE","message":"..."}`.

### `GET /api/v1/courses`
```json
[ {"id":"a1","name":"A1"}, {"id":"a2","name":"A2"}, {"id":"b1","name":"B1"}, {"id":"b2","name":"B2"} ]
```

### `GET /api/v1/courses/{id}`
```json
{ "id": "b1", "name": "B1", "units": [] }  // units now filled, see 059
```
`404 COURSE_NOT_FOUND` for an unknown id. `units` lists the course units (see `specs/059-course-units/contracts/api.md`).

## Not provided (by design)
No create, update, reorder, delete or icon-upload endpoints exist (FR-005). `SecurityConfig` opens only `GET /api/v1/courses` and `GET /api/v1/courses/**` as public.
