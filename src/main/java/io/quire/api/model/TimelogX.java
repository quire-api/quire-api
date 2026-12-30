package io.quire.api.model;

import io.swagger.annotations.ApiModel;
import io.swagger.annotations.ApiModelProperty;

@ApiModel(description = "A time log as the time log endpoints return it, with more about the user.")
public class TimelogX extends SimpleTimelog {

    @ApiModelProperty(
        value = "User who recorded this time log.",
        position = 3
    )
    public SimpleIdentity getUser() { return null; }
}
