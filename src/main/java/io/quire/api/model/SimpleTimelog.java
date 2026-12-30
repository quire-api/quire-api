package io.quire.api.model;

import io.swagger.annotations.ApiModel;
import io.swagger.annotations.ApiModelProperty;

// Timelog and TimelogX add the user
public class SimpleTimelog {

    @ApiModelProperty(
        value = "Start timestamp (UTC) for this time log.",
        example = "2026-04-26T09:00:00.000Z",
        position = 1
    )
    public String getStart() { return null; }

    @ApiModelProperty(
        value = "End timestamp (UTC) for this time log.",
        example = "2026-04-26T10:30:00.000Z",
        position = 2
    )
    public String getEnd() { return null; }

    @ApiModelProperty(
        value = "Whether this time log is billable. May be omitted in responses when false.",
        example = "true",
        position = 4
    )
    public boolean getBillable() { return false; }

    @ApiModelProperty(
        value = "Optional note for this time log.",
        example = "A piece of cake",
        position = 5
    )
    public String getNote() { return null; }
}
