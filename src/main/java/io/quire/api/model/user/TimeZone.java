package io.quire.api.model.user;

import io.swagger.annotations.*;

@ApiModel(description = "A time zone.")
public class TimeZone {

    @ApiModelProperty(
        value = "Offset from UTC, in minutes.",
        example = "480"
    )
    public int getOffset() { return 0; }

    @ApiModelProperty(
        value = "Name of the time zone.",
        example = "Asia/Taipei"
    )
    public String getName() { return null; }
}
