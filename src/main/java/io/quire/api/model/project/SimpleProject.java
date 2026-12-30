package io.quire.api.model.project;

import io.quire.api.model.SimpleIdentity;
import io.swagger.annotations.*;

@ApiModel(description = "A project in the short form.")
public class SimpleProject extends SimpleIdentity {

    @ApiModelProperty(
        value = "Display name of the project.",
        example = "My Project"
    )
    public String getName() { return null; }

    @ApiModelProperty(
        value = "Project ID.",
        example = "my_project"
    )
    public String getId() { return null; }

    @ApiModelProperty(
        value = "URL of this project on the Quire website.",
        example = "https://quire.io/w/my_project"
    )
    public String getUrl() { return null; }
}
