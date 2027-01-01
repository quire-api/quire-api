package io.quire.api.model.field;

import java.math.BigDecimal;
import java.util.List;
import java.util.Map;

import io.swagger.annotations.ApiModelProperty;

/**
 * Request body for updating a custom-field definition
 * (`PUT /project/update-field/{oid}?name={fieldName}` or
 * `PUT /insight/update-field/{oid}?name={fieldName}`).
 *
 * All keys are optional; any key omitted preserves the existing value
 * (flag keys are merged, not replaced). Use
 * `/rename-field/{oid}?name={fieldName}&new-name={newName}` to rename.
 *
 * Enum-like string values (`type`, `resultType`, `durationFormat`,
 * `lookupType`, and `when`/`op` within `conditionFormat`) are accepted
 * case-insensitively on input.
 */
public class UpdateFieldBody {

    @ApiModelProperty(
        value = "(Optional) Field type. Immutable on update — if supplied, "
              + "must match the existing field's type. Usually omitted; "
              + "include only to verify the stored type. "
              + FieldDefinition.TYPES_BY_OWNER + " "
              + FieldDefinition.KEY_FOR_TYPE,
        example = "number",
        allowableValues = "text, number, money, date, duration, select, "
                        + "checkbox, user, task, hyperlink, email, formula, "
                        + "file, lookup"
    )
    public String getType() { return null; }

    @ApiModelProperty(
        value = "(Optional) Allow multiple values. "
              + "Applies to `select`, `user`, `task`, and `file` (always true for `file`).",
        example = "true"
    )
    public Boolean getMultiple() { return null; }

    @ApiModelProperty(
        value = "(Optional) Hide this field from the task detail panel.",
        example = "false"
    )
    public Boolean getHidden() { return null; }

    @ApiModelProperty(
        value = "(Optional) Clear this field when duplicating a task.",
        example = "false"
    )
    public Boolean getClearOnDup() { return null; }

    @ApiModelProperty(
        value = "(Optional) Hide this field and its values from guests and from "
              + "the visitors of a public project or of a share link. A choice "
              + "only without `viewMembers`; with it, the field is always hidden "
              + "from them, so `false` is rejected with `400`.",
        example = "false"
    )
    public Boolean getPrivate() { return null; }

    @ApiModelProperty(
        value = "(Optional) Users who can view this field's values; an admin "
              + "not named sees the definition, not the values. Each entry is a user ID, OID, or "
              + "email, or `\"me\"` for the authenticated user, and must be a "
              + "member of the field's owner, an external team's member "
              + "included. Pass `[]` for the admins only, or null for everyone "
              + "`private` allows.",
        example = "[\"me\", \"john\"]"
    )
    public List<String> getViewMembers() { return null; }

    @ApiModelProperty(
        value = "(Optional) Users who can edit the values, in the same form as "
              + "`viewMembers`; an admin not named can't. Editing also "
              + "requires viewing the field. Pass `[]` for the admins only, or "
              + "null for anyone who can edit the task. `locked` stops editing "
              + "in Quire regardless of this list; the API ignores the lock, so "
              + "this list still applies to API writes.",
        example = "[\"me\"]"
    )
    public List<String> getEditMembers() { return null; }

    @ApiModelProperty(
        value = "(Optional) Lock the values: no one can edit them in Quire, "
              + "admins included, while the API still can, e.g., to push values "
              + "from another system.",
        example = "false"
    )
    public Boolean getLocked() { return null; }

    @ApiModelProperty(
        value = "(Optional, `date` only) Include time-of-day in addition to the date.",
        example = "false"
    )
    public Boolean getWithTime() { return null; }

    @ApiModelProperty(
        value = "(Optional, `number` only) Format the value as a percentage.",
        example = "false"
    )
    public Boolean getPercent() { return null; }

    @ApiModelProperty(
        name = "nDecimal", // else it would be "ndecimal"
        value = "(Optional, `number`/`money` only) Number of decimal digits. "
              + "`-1` means no rounding.",
        example = "2",
        allowableValues = "-1, 0, 1, 2, 3"
    )
    public Integer getNDecimal() { return null; }

    @ApiModelProperty(
        value = "(Optional, `money`/`formula` only) Currency symbol. "
              + "Pass `$` to reset a money field to its default.",
        example = "USD"
    )
    public String getCurrency() { return null; }

    @ApiModelProperty(
        value = "(Optional, `duration`/`formula` only) Duration display format.",
        example = "hh:mm",
        allowableValues = "hh:mm:ss, hh:mm, 1h1m, 1h, 1d1h, dd:hh:mm:ss, "
                        + "dd:hh:mm, dd:hh"
    )
    public String getDurationFormat() { return null; }

    @ApiModelProperty(
        value = "(Optional, `formula` only) Formula expression, at most "
              + "5,120 characters.",
        example = "SUM(Subtask.Amount)"
    )
    public String getFormula() { return null; }

    @ApiModelProperty(
        value = "(Optional, `formula` only) Expected result type.",
        example = "number",
        allowableValues = "text, number, money, date, duration, checkbox"
    )
    public String getResultType() { return null; }

    @ApiModelProperty(
        value = "(Optional, `select` only) Replacement option list, each an "
              + "object with `name`, an optional `color`, and an optional "
              + "`from`. It replaces the entire set; `[]` removes every option. "
              + "To rename an option, give its current name in `from`, e.g. "
              + "`{\"name\": \"Critical\", \"from\": \"High\"}`; tasks set to it "
              + "get the new name. Without `from`, nothing is treated as a "
              + "rename: a current option that no entry names, in `name` or "
              + "`from`, is removed, and tasks set to it lose that value. An "
              + "entry without `color` keeps the current color of the option "
              + "it matches (by `from`, else by `name`)."
    )
    public List<UpdateFieldOption> getOptions() { return null; }

    @ApiModelProperty(
        value = "(Optional, `lookup` only) Map from lookup key to numeric value. "
              + FieldDefinition.LOOKUP_KEYS + FieldDefinition.LOOKUP_KEYS_400
              + ", unless the field already has it. Replaces the entire map.",
        example = FieldDefinition.LOOKUP_EXAMPLE
    )
    public Map<String, BigDecimal> getLookup() { return null; }

    @ApiModelProperty(
        value = "(Optional, `lookup` only) Source type for lookup keys. To "
              + "change it, pass `lookup` too: the keys the field has are of "
              + "the current type, so they return `400`.",
        example = "User",
        allowableValues = "User, Task, Project, Organization"
    )
    public String getLookupType() { return null; }

    @ApiModelProperty(
        value = "(Optional) Replacement conditional-format rules. It "
              + "replaces the entire list; `[]` removes every rule."
    )
    public List<FieldConditionFormat> getConditionFormat() { return null; }
}
