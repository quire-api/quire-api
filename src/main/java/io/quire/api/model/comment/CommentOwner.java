package io.quire.api.model.comment;

import io.quire.api.model.NamedEntity;
import io.swagger.annotations.*;

public class CommentOwner extends NamedEntity {

    @ApiModelProperty(
        value = "ID of the owner: for a task, its ID (an integer, unique "
              + "within its project); for a chat channel, its ID (a string).",
        example = "42"
    )
    public Object getId() { return null; }

    @ApiModelProperty(
        value = "Type of the owner: `Task` or `Chat`.",
        example = "Task",
        allowableValues = "Task, Chat"
    )
    public String getType() { return null; }

    @ApiModelProperty(
        value = "URL of this owner on the Quire website.",
        example = "https://quire.io/w/my_project/42"
    )
    public String getUrl() { return null; }

    @ApiModelProperty(
        value = "Color index for the icon of a chat channel, such as `37`. "
              + "Omitted for a task.",
        example = "37"
    )
    public String getIconColor() { return null; }

    @ApiModelProperty(
        value = "Image URL of a chat channel, empty if it has none. Omitted "
              + "for a task.",
        example = "https://quire.s3.amazonaws.com/oid/image.jpg"
    )
    public String getImage() { return null; }
}
