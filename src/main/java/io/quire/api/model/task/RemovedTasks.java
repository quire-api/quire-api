package io.quire.api.model.task;

import io.swagger.annotations.ApiModel;

// The response of bulk-remove. A list with nulls can't be said in Java, so
// examples.yaml does.
@ApiModel(
    description = "One entry per task reference of the request, in the same "
        + "order: the `oid` of the removed task, or `null` if the task wasn't "
        + "found."
)
public class RemovedTasks {
}
