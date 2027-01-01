package io.quire.api.model.field;

import java.math.BigDecimal;
import java.util.List;
import java.util.Map;

import io.quire.api.model.SimpleIdentity;
import io.swagger.annotations.ApiModelProperty;

/**
 * A custom-field definition on a Project or Insight view.
 *
 * Field-definition shape returned by the Project and Insight APIs and
 * accepted (with a few differences) by the add/update extensions.
 *
 * Enum-like string values are emitted in the canonical casing shown on
 * each field below (casing varies per field — e.g. `type` is lowercase,
 * `lookupType` is PascalCase) and accepted case-insensitively on input.
 */
public class FieldDefinition {

    // AddFieldBody and UpdateFieldBody share this.
    static final String LOOKUP_EXAMPLE =
        "{\"Dyh2YkFcu9uLgLFIeN1kB4Ld\": 2, \"iDsPd.QP_qM.hN.Trymukn8b\": 1}";

    // The field-definition models of this package share these.
    static final String LOOKUP_KEYS =
        "Keys are OIDs of the configured `lookupType` entity (e.g. user OIDs, "
      + "or external teams' OIDs, when `lookupType=User`; sections' OIDs when "
      + "`lookupType=Task`), or `noneUser` "
      + "(`User`), `noneSection` (`Task`) or `noneSublist` (`Sublist`) for "
      + "the tasks with no assignee, section or sublist. ";

    static final String LOOKUP_KEYS_400 =
        "A key that is neither returns `400`";

    static final String TYPES_BY_OWNER =
        "A project's field is one of `text`, `number`, `money`, `date`, "
      + "`duration`, `select`, `checkbox`, `user`, `task`, `hyperlink`, "
      + "`email`, `formula` and `file`; an insight's field is `formula` or "
      + "`lookup`.";

    static final String KEY_FOR_TYPE =
        "A key for another type, such as `options` on a `number` field, "
      + "returns `400`, and so does an unknown key.";

    @ApiModelProperty(
        value = "Field type. " + TYPES_BY_OWNER,
        example = "number",
        allowableValues = "text, number, money, date, duration, select, "
                        + "checkbox, user, task, hyperlink, email, formula, "
                        + "file, lookup",
        required = true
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
        value = "(Optional) Whether guests and the visitors of a public project "
              + "or of a share link can't view this field and its values. "
              + "Present only when `viewMembers` is absent, the one case where "
              + "it is a choice; with `viewMembers`, the field is always "
              + "hidden from them.",
        example = "false"
    )
    public Boolean getPrivate() { return null; }

    @ApiModelProperty(
        value = "(Optional) The users who can view this field's values; an "
              + "admin not named sees the definition, not the values. An empty "
              + "list means the admins only. Absent means everyone `private` "
              + "allows. The API returns only the fields the caller can view, "
              + "and only their values on a task.",
        example = "[{\"oid\":\"iDsPd.QP_qM.hN.Trymukn8b\",\"id\":\"john\",\"name\":\"John\"}]"
    )
    public List<SimpleIdentity> getViewMembers() { return null; }

    @ApiModelProperty(
        value = "(Optional) The users who can edit the values; an admin not "
              + "named can't. An empty list means the admins only. "
              + "Absent means anyone who can edit the task. Editing also "
              + "requires viewing the field. `locked` stops editing in Quire "
              + "regardless of this list; the API ignores the lock, so this "
              + "list still applies to API writes.",
        example = "[]"
    )
    public List<SimpleIdentity> getEditMembers() { return null; }

    @ApiModelProperty(
        value = "(Optional) Whether the values are locked: no one can edit them "
              + "in Quire, admins included, while the API still can, e.g., to "
              + "push values from another system.",
        example = "false"
    )
    public Boolean getLocked() { return null; }

    @ApiModelProperty(
        value = "Whether you can set this field's values through the API, on "
              + "the tasks you can edit (changing the definition needs an "
              + "admin). `false` for a `formula` field, when you can't edit "
              + "tasks in the project (a guest, or an app not granted editing "
              + "tasks), and for a field whose `viewMembers` or `editMembers` "
              + "leaves you out (an empty list admits only the admins). "
              + "`locked` doesn't count, since the API ignores "
              + "it. A project's fields only, and not in webhooks; ignored "
              + "when adding or updating a field.",
        example = "true"
    )
    public Boolean getEditable() { return null; }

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
        value = "(Optional, `money` or `formula` only) Currency symbol. "
              + "When omitted on a money field, defaults to `$`.",
        example = "USD"
    )
    public String getCurrency() { return null; }

    @ApiModelProperty(
        value = "(Optional, `duration` or `formula` only) Duration display format.",
        example = "hh:mm",
        allowableValues = "hh:mm:ss, hh:mm, 1h1m, 1h, 1d1h, dd:hh:mm:ss, "
                        + "dd:hh:mm, dd:hh"
    )
    public String getDurationFormat() { return null; }

    @ApiModelProperty(
        value = "(`formula` only) Formula expression.",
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
        value = "(`select` only) Option list."
    )
    public List<FieldOption> getOptions() { return null; }

    @ApiModelProperty(
        value = "(`lookup` only) Map from lookup key to numeric value. "
              + LOOKUP_KEYS + "Values are numbers.",
        example = LOOKUP_EXAMPLE
    )
    public Map<String, BigDecimal> getLookup() { return null; }

    @ApiModelProperty(
        value = "(Optional, `lookup` only) Source type for lookup keys. Default: `User`.",
        example = "User",
        allowableValues = "User, Task, Project, Sublist"
    )
    public String getLookupType() { return null; }

    @ApiModelProperty(
        value = "(Optional) Conditional-format rules. "
              + "Applicable to `date` (date rules use `when`) and to "
              + "`number`/`money`/`duration`/`lookup` (value rules use `op`/`first`/`second`). "
              + "A `formula` is resolved by its `resultType`: "
              + "`date` → date rules, `number`/`money`/`duration` → value rules."
    )
    public List<FieldConditionFormat> getConditionFormat() { return null; }
}
