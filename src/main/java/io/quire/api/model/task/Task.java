package io.quire.api.model.task;

import io.quire.api.model.*;
import io.quire.api.model.approval.Approval;
import io.swagger.annotations.*;

import java.util.List;

public class Task extends SimpleTask {

	@ApiModelProperty(value = "Contains the recurrence details of this task. "
		+ "Omitted if the task does not repeat.",
		position = 4)
	public RecurrenceX getRecurrence() { return null; }

	@ApiModelProperty(value = "The estimated time to complete the task, expressed in seconds. "
		+ "Omitted if no estimate has been specified.",
		example = "500", position = 4)
	public int getEtc() { return 0; }
	@ApiModelProperty(value = "The time log entries associated with this task. "
		+ "Omitted for a guest member, and for a non-member of a public project, "
		+ "when the project hides time logs from guests (its default).",
		position = 4)
	public List<Timelog> getTimelogs() { return null; }

	@ApiModelProperty(value = "A list of users who assigned this task, each as `{oid, id, name}`. "
		+ "Each item in assignors corresponds by index to the matching item in assignees "
		+ "(e.g., the first assignee was assigned by the first assignor).", position = 5)
	public List<TaskUser> getAssignors() { return null; }

	@ApiModelProperty(value = "The external team to which this task belongs. "
		+ "Omitted if this task is not associated with any external team.",
		position = 5)
	public SimpleTaggingEntity getPartner() { return null; }

	@ApiModelProperty(value = "The user who assigned this task to the external team, as `{oid, id, name}`. "
		+ "If `null`, the task is not associated with any external team.",
		position = 5)
	public TaskUser getPartnerBy() { return null; }

	@ApiModelProperty(value = "Indicates the display order of this task in the board view. "
		+ "A smaller value means the task appears earlier. "
		+ "This field is only relevant in board view and has no meaning elsewhere.",
		example = "99", position = 6)
	public int getOrder() { return 0; }

	@ApiModelProperty(value = "The list of files attached to this task.", position = 8)
	public List<Attachment> getAttachments() { return null; }
	@ApiModelProperty(value = "The ID of the attachment used as the cover image for this task.",
		example = "qfqVmUtC",position = 8)
	public String getCover() { return null; }

	@ApiModelProperty(value = "The number of subtasks belonging to this task. "
		+ "List them with `GET /task/list/id/{projectId}/{taskId}` "
		+ "(or `GET /task/list/{oid}`).",
		example = "5", position = 10)
	public int getChildCount() { return 0; }

	@ApiModelProperty(value = "The timestamp of the most recent status change for this task.",
		example = "2018-12-22T02:06:58.158Z", position = 70)
	public String getToggledAt() { return null; }
	@ApiModelProperty(value = "The user who last changed the status of this task, as `{oid, id, name}`. "
		+ "`null` if its status has never changed.",
		position = 71)
	public TaskUser getToggledBy() { return null; }

	@ApiModelProperty(value = "When the task was archived (hidden by peekaboo). "
		+ "Omitted if it isn't archived.",
		example = "2026-04-01T08:00:00.000Z", position = 76)
	public String getArchivedAt() { return null; }
	@ApiModelProperty(value = "The user who archived the task, as `{oid, id, name}`. "
		+ "`null` or omitted if it isn't archived.",
		position = 77)
	public TaskUser getArchivedBy() { return null; }
	@ApiModelProperty(value = "When an archived task shows again: set if it was hidden "
		+ "for a number of days or until a time (`peekaboo` with a positive "
		+ "integer or a date/time string). Omitted otherwise.",
		example = "2026-04-08T08:00:00.000Z", position = 78)
	public String getReshowAt() { return null; }

	@ApiModelProperty(value = "The list of users who are following this task, each as `{oid, id, name}`.", position = 60)
	public List<TaskUser> getFollowers() { return null; }
	@ApiModelProperty(value = "The list of users who have muted this task and will not receive notifications about it, even if they are assigned. "
		+ "Each as `{oid, id, name}`.", position = 60)
	public List<TaskUser> getMutes() { return null; }
	@ApiModelProperty(value = "The list of users who have marked this task as a favorite, each as `{oid, id, name}`.", position = 60)
	public List<TaskUser> getFavorites() { return null; }

	@ApiModelProperty(value = "Represents the timestamp of the most recent edit to this record.", example = "2018-12-22T02:06:58.158Z", position = 72)
	public String getEditedAt() { return null; }

	@ApiModelProperty(value = "Indicates the timestamp of the most recent comment posted on this record.\n\n"
		+ "Omitted if the record has never had a comment.\n\n"
		+ "Since comments can be removed, this value may not always match the current set of comments.",
		example = "2023-12-22T09:06:28.253Z", position = 73)
	public String getCommentedAt() { return null; }

	@ApiModelProperty(value = "The task's current approval state. "
		+ "Omitted if no approval has been requested. "
		+ "Mutate via `POST /task/approve/id/{projectId}/{taskId}` "
		+ "(request / approve / reject / change) and "
		+ "`DELETE /task/revoke-approval/id/{projectId}/{taskId}` (cancel), "
		+ "or their OID forms `POST /task/approve/{oid}` and "
		+ "`DELETE /task/revoke-approval/{oid}`.",
		position = 75)
	public Approval getApproval() { return null; }

	@ApiModelProperty(value = "PLACEHOLDER — no key is literally named `yourField`. "
		+ "Each custom field with a value on the task appears as a top-level key "
		+ "named after the field (as defined via `/project/add-field`), e.g. "
		+ "`\"Cost\": 120`. A field you can't view is left out, and so is a field "
		+ "with no value, except a formula, which is always present. Values by "
		+ "field type:\n\n"
		+ "- Select: a list of option names, e.g. `[\"High\"]`.\n"
		+ "- User: a list of `{oid, id, name}`.\n"
		+ "- Task: a list of `{oid, id}`.\n"
		+ "- Date: `yyyy-MM-dd`, or `yyyy-MM-dd'T'HH:mm:ss'Z'` with a time.\n"
		+ "- Duration: a number of seconds.\n"
		+ "- Formula: its computed value. Files, time logs, an approval, tags "
		+ "and an external team take the shapes of the task's own fields, users "
		+ "are user objects, and comments take the shape of a comment.\n"
		+ "- File: a list of attachments, each as in `attachments`.\n"
		+ "- Others (Text, Number, Money, Checkbox, Email, Hyperlink, …): "
		+ "the value as set.",
		position = 90)
	public Object getYourField() { return null; }

	@ApiModelProperty(value = "The subtasks, each with its own `tasks`. Only in a list of subtasks "
		+ "with `?depth>1`: an empty list if there are none; omitted if they weren't "
		+ "walked, because of the depth or the plan's cap.",
		position = 100)
	public List<Task> getTasks() { return null; }

	@ApiModelProperty(value = "`true` if the plan's cap left out siblings after this task. "
		+ "Only in a list of subtasks with `?depth>1`; omitted otherwise.",
		example = "true", position = 101)
	public boolean getCropped() { return false; }

	@ApiModelProperty(value = "The token of the next page, to pass as `?cursor=`. "
		+ "Only on the last item of a page of a task list or search, "
		+ "and only if there are more.",
		example = "2MmYOpJH_ZLeehIjjytH1Rwr", position = 102)
	public String getCursor() { return null; }
}
