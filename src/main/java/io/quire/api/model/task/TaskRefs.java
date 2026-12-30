package io.quire.api.model.task;

import io.swagger.annotations.ApiModel;

// The body of the bulk endpoints that take only references. A list of integers
// and strings can't be said in Java, so examples.yaml and openapi.yaml do.
@ApiModel(
    description = "Task references. Each element is a task OID (string), an "
        + "integer ID, or a `\"#<id>\"` string."
)
public class TaskRefs {
}
