package io.quire.api.model;

import io.quire.api.model.task.TaskUser;
import io.swagger.annotations.ApiModel;
import io.swagger.annotations.ApiModelProperty;

@ApiModel(description = "A time log of a task record.")
public class Timelog extends SimpleTimelog {

    @ApiModelProperty(
        value = "User who recorded this time log, as `{oid, id, name}`.",
        position = 3
    )
    public TaskUser getUser() { return null; }
}
