package io.quire.api.model.work;

import io.quire.api.model.*;
import io.swagger.annotations.*;

public class WorkOwner extends SimpleIdentity {

    @ApiModelProperty(
        value = "Type of the owner: `Project`, `Organization`, `Folder`, or `Lot` (a smart folder).",
        example = "Project"
    )
    public String getType() { return null; }

    @ApiModelProperty(
        value = "Display name of this owner.",
        example = "My Project"
    )
    public String getName() { return null; }

    @ApiModelProperty(
        value = "ID of this owner.",
        example = "my_project"
    )
    public String getId() { return null; }

    @ApiModelProperty(
        value = "URL of this owner on the Quire website.",
        example = "https://quire.io/w/my_project"
    )
    public String getUrl() { return null; }
}
