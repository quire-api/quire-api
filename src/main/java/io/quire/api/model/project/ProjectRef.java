package io.quire.api.model.project;

import io.quire.api.model.SimpleEntityWithId;
import io.swagger.annotations.*;

@ApiModel(description = "A project as `{oid, id}`.")
public class ProjectRef extends SimpleEntityWithId {

    @ApiModelProperty(
        value = "Project ID.",
        example = "my_project"
    )
    public String getId() { return null; }
}
