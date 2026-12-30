package io.quire.api.model.organization;

import io.quire.api.model.SimpleIdentity;
import io.swagger.annotations.*;

@ApiModel(description = "An organization in the short form.")
public class SimpleOrganization extends SimpleIdentity {

    @ApiModelProperty(
        value = "Display name of the organization.",
        example = "My Organization"
    )
    public String getName() { return null; }

    @ApiModelProperty(
        value = "Organization ID.",
        example = "my_organization"
    )
    public String getId() { return null; }

    @ApiModelProperty(
        value = "URL of this organization on the Quire website.",
        example = "https://quire.io/c/my_organization"
    )
    public String getUrl() { return null; }
}
