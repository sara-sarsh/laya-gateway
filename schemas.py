"""Pydantic request/response schemas and fail-fast question validation."""
from __future__ import annotations

from typing import Annotated, Any, Dict, List, Literal, Optional, Union

from pydantic import BaseModel, ConfigDict, Field, field_validator, model_validator

MAX_QUESTIONS_PER_REQUEST = 100
MAX_BATCH_SIZE = 128

StateInput = Union[str, Dict[str, Any], List[Any]]


def _validate_non_empty_state(value: StateInput) -> StateInput:
    if isinstance(value, str) and not value.strip():
        raise ValueError("state string must not be empty or whitespace")
    if isinstance(value, (dict, list)) and len(value) == 0:
        raise ValueError("state container must not be empty")
    return value


class NoulQuestion(BaseModel):
    """Binary yes/no decision question."""

    model_config = ConfigDict(extra="forbid")

    type: Literal["noul"]
    instructions: str = Field(min_length=1)
    criteria: Optional[Dict[str, Any]] = None
    labels: Optional[Dict[str, str]] = None

    @field_validator("instructions")
    @classmethod
    def _non_blank_instructions(cls, value: str) -> str:
        if not value.strip():
            raise ValueError("instructions must not be blank")
        return value

    @field_validator("criteria")
    @classmethod
    def _validate_noul_criteria(cls, value: Optional[Dict[str, Any]]) -> Optional[Dict[str, Any]]:
        if value is None:
            return value
        keys = {str(k).lower() for k in value}
        if not keys <= {"true", "false"}:
            raise ValueError(
                "noul criteria keys must be a subset of {'true', 'false'}, got %s" % sorted(keys)
            )
        return value

    @field_validator("labels")
    @classmethod
    def _validate_noul_labels(cls, value: Optional[Dict[str, str]]) -> Optional[Dict[str, str]]:
        if value is None:
            return value
        if set(value) != {"true", "false"}:
            raise ValueError("noul labels must contain exactly 'true' and 'false'")
        t_lbl = value["true"].strip()
        f_lbl = value["false"].strip()
        if not t_lbl or not f_lbl or t_lbl == f_lbl:
            raise ValueError("noul labels must be distinct non-empty strings")
        return {"false": f_lbl, "true": t_lbl}


class ChoiceQuestion(BaseModel):
    """Single-select classification question across closed options."""

    model_config = ConfigDict(extra="forbid")

    type: Literal["choice"]
    instructions: str = Field(min_length=1)
    criteria: Union[Dict[str, Any], List[str]]

    @field_validator("instructions")
    @classmethod
    def _non_blank_instructions(cls, value: str) -> str:
        if not value.strip():
            raise ValueError("instructions must not be blank")
        return value

    @field_validator("criteria")
    @classmethod
    def _validate_choice_criteria(
        cls, value: Union[Dict[str, Any], List[str]]
    ) -> Union[Dict[str, Any], List[str]]:
        if len(value) == 0:
            raise ValueError("choice question requires at least one criterion")
        if isinstance(value, list) and any(not str(item).strip() for item in value):
            raise ValueError("choice list options must not be blank")
        return value


class ScoreQuestion(BaseModel):
    """Ordered rubric scoring question (lowest level at index 0)."""

    model_config = ConfigDict(extra="forbid")

    type: Literal["score"]
    instructions: str = Field(min_length=1)
    criteria: List[Any] = Field(min_length=1)

    @field_validator("instructions")
    @classmethod
    def _non_blank_instructions(cls, value: str) -> str:
        if not value.strip():
            raise ValueError("instructions must not be blank")
        return value


QuestionSpec = Annotated[
    Union[NoulQuestion, ChoiceQuestion, ScoreQuestion],
    Field(discriminator="type"),
]


def _validate_questions_map(questions: Dict[str, QuestionSpec]) -> Dict[str, QuestionSpec]:
    if not questions:
        raise ValueError("questions must contain at least one question")
    if len(questions) > MAX_QUESTIONS_PER_REQUEST:
        raise ValueError(
            "too many questions (%d > %d)" % (len(questions), MAX_QUESTIONS_PER_REQUEST)
        )
    return questions


def serialize_questions(questions: Dict[str, QuestionSpec]) -> Dict[str, Dict[str, Any]]:
    """Convert validated Pydantic question specs to plain dicts expected by laya."""
    return {
        qid: q.model_dump(exclude_none=True)
        for qid, q in questions.items()
    }


class RouteRequest(BaseModel):
    """Dry-run routing request without running model inference."""

    model_config = ConfigDict(extra="forbid")

    state: StateInput
    questions: Optional[Dict[str, QuestionSpec]] = None
    model: Optional[str] = None
    task: Optional[str] = None
    lang: Optional[str] = None

    @field_validator("state")
    @classmethod
    def _check_state(cls, value: StateInput) -> StateInput:
        return _validate_non_empty_state(value)


class PredictionRequest(BaseModel):
    """Single-state decision prediction request."""

    model_config = ConfigDict(extra="forbid")

    state: StateInput
    questions: Dict[str, QuestionSpec]
    model: Optional[str] = None
    task: Optional[str] = None
    lang: Optional[str] = None
    max_len: Optional[int] = Field(default=None, ge=32, le=8192)
    head_max_len: Optional[int] = Field(default=None, ge=16, le=4096)

    @field_validator("state")
    @classmethod
    def _check_state(cls, value: StateInput) -> StateInput:
        return _validate_non_empty_state(value)

    @field_validator("questions")
    @classmethod
    def _check_questions(cls, value: Dict[str, QuestionSpec]) -> Dict[str, QuestionSpec]:
        return _validate_questions_map(value)

    @model_validator(mode="after")
    def _check_lengths(self) -> "PredictionRequest":
        if (
            self.max_len is not None
            and self.head_max_len is not None
            and self.head_max_len >= self.max_len
        ):
            raise ValueError("head_max_len must be smaller than max_len")
        return self


class BatchPredictionItem(BaseModel):
    """Single item inside a batch decision request."""

    model_config = ConfigDict(extra="forbid")

    state: StateInput
    questions: Dict[str, QuestionSpec]
    model: Optional[str] = None
    task: Optional[str] = None
    lang: Optional[str] = None

    @field_validator("state")
    @classmethod
    def _check_state(cls, value: StateInput) -> StateInput:
        return _validate_non_empty_state(value)

    @field_validator("questions")
    @classmethod
    def _check_questions(cls, value: Dict[str, QuestionSpec]) -> Dict[str, QuestionSpec]:
        return _validate_questions_map(value)


class BatchPredictionRequest(BaseModel):
    """Multi-state batch decision request."""

    model_config = ConfigDict(extra="forbid")

    requests: List[BatchPredictionItem] = Field(min_length=1, max_length=MAX_BATCH_SIZE)
    batch_size: Optional[int] = Field(default=None, ge=1, le=MAX_BATCH_SIZE)


class BatchRouteRequest(BaseModel):
    """Dry-run batch routing request."""

    model_config = ConfigDict(extra="forbid")

    requests: List[RouteRequest] = Field(min_length=1, max_length=MAX_BATCH_SIZE)


class DecideRequest(BaseModel):
    """JSON-Schema-driven structured decision request."""

    model_config = ConfigDict(extra="forbid", populate_by_name=True)

    state: StateInput
    json_schema: Dict[str, Any] = Field(alias="schema")
    model: Optional[str] = None
    task: Optional[str] = None
    lang: Optional[str] = None
    return_details: bool = True

    @field_validator("state")
    @classmethod
    def _check_state(cls, value: StateInput) -> StateInput:
        return _validate_non_empty_state(value)
