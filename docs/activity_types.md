# Activity Types

## Task-related activities

| Type | Description | `what` | [`taskSummaries`](#tasksummaries) |
|--:|--|--|--|
| 0 | Adds a task. | Task | All tasks being added. |
| 1 | Removes a task. | Task | All tasks being removed. |
| 3 | Edits a task’s details. | Task | |
| 4 | Moves a task. | Task | |
| 5 | Completes a task. | Task | All tasks being completed. |
| 6 | Reopens a task. | Task | All tasks being reopened. |
| 7 | Assigns a member to a task. | Task | |
| 8 | Unassigns a member from a task. | Task | |
| 9 | Sets a due date for a task. | Task | |
| 10 | Clears the due date. | Task | |
| 11 | Changes the status. | Task | |
| 12 | Peekaboos a task. | Task | All tasks being peekabooed. |
| 13 | Reshows a task. | Task | All tasks being reshowed. |
| 14 | Sets a value on a task’s custom field. | Task | |
| 15 | Removes the value from a task’s custom field. | Task | |
| 16 | Adds a comment. | Task | |
| 17 | Undoes completion. | Task | All tasks being reopened. |
| 18 | Undoes removal. | Task | All tasks being un-removed. |
| 19 | Undoes peekaboo. | Task | All tasks being reshowed. |
| 20 | Adds an attachment. | Task | |
| 21 | Removes an attachment. | Task | |
| 22 | Adds an attachment to a comment. | Task | |
| 23 | Removes an attachment from a comment. | Task | |
| 24 | Sets an external team on a task. | Task | |
| 25 | Removes an external team from a task. | Task | |
| 26 | Undoes comment removal. | Task | |
| 27 | Removes a comment from a task. | Task | |
| 28 | Adds a tag to a task. | Task | |
| 29 | Removes a tag from a task. | Task | |
| 31 | Duplicates a task. | Task | All tasks being added. |
| 32 | Mentions a member in a comment or description. | Task | |
| 33 | Duplicates a recurring task automatically upon completion. | Task | All tasks being added. |
| 34 | Edits a time log. | Task | |
| 35 | Sets the priority. | Task | |
| 36 | Changes the task type. | Task | |
| 37 | Edits a comment. | Task | |
| 38 | Sets a start date for a task. | Task | |
| 39 | Clears the start date. | Task | |
| 40 | Adds a successor to a task. | Task | |
| 41 | Removes a successor from a task. | Task | |
| 42 | Adds a predecessor to a task. | Task | |
| 43 | Removes a predecessor from a task. | Task | |
| 44 | Requests approval for a task. | Task | |
| 45 | Approves an approval request for a task. | Task | |
| 46 | Rejects an approval request for a task. | Task | |
| 47 | Requests changes to an approval request for a task. | Task | |
| 48 | Revokes an approval request for a task. | Task | |
| 49 | Revokes an approval for a task. | Task | |
| 50 | Revokes an approval rejection for a task. | Task | |
| 51 | Revokes a change request for a task. | Task | |
| [52](#transfer-task) | Transfers a task to another project. | Task | |
| 84 | Adds a reminder to a task. | Task | |
| 86 | Favorites a task (♥). | Task | |
| 87 | Edits a task's reminder. | Task | |
| 88 | Removes a task's reminder. | Task | |

**Notes**

- For types `5`, `6`, and `11`, two extra fields are included in `data`:  
  `status` (new value) and `previousStatus` (prior value).
- For types `9` and `38`, `value` is a string: the date, such as `"2026-05-25"`, or the date/time in UTC, such as `"2026-05-25T09:30Z"`.
- For types `84`, `87`, and `88`, `value` is the reminder, as `GET /reminder/{oid}` returns it — only its `oid` for `88`, since the reminder is gone.
- A reminder that changes because its task did (the task gaining or losing its date, being duplicated or transferred) sends none of these; the task's own activity reports it.

### taskSummaries

An additional field of `data` for activities that can affect multiple tasks -- for example, removing a task that has subtasks (`1`). This field is a list of `map` instances. Each `map` represents a task that was changed. If any of that task's subtasks were also changed, they are included in the map’s `tasks` field.

Each `map` holds some of the fields that [Get a task by ID](https://quire.io/dev/api/#operation--task-id--projectId---taskId--get) returns, in the same form: `name` comes with `nameText` and `nameHtml`, and `description` (Markdown) with `descriptionText` and `descriptionHtml`.

For example, suppose there are two tasks, `A` and `B`, where `B` is a subtask of `A`. When `A` is removed, the hook will receive the following content in `taskSummaries`.

```
[
  {
    "id": 1,
    "name": "**A**",
    "nameText": "A",
    "nameHtml": "<strong>A</strong>",
    "tasks": [
      {
        "id": 2,
        "name": "B",
        "nameText": "B",
        "nameHtml": "B",
        "due": "2026-05-25"
      }
    ]
  }
]
```

### Transfer Task

When tasks are transferred, additional activities are sent.

**Case 1: Transferring a copy**

The target project will receive a duplicate-task event (`31`). You can find the content of all copied tasks —including all subtasks— in the [`taskSummaries`](#tasksummaries) field.

> Note: In this case, you won’t receive the transfer-task event (`52`).
> Quire treats this as duplication rather than a transfer.

**Case 2: Transferring *without* making a copy**

The source project will receive a remove-task event (`1`), and the target project will receive an add-task event (`0`). You can find the content of all transferred tasks  —including all subtasks—  in the [`taskSummaries`](#tasksummaries) field.

---

## Project-related activities

| Type | Description | `what` |
|--:|--|--|
| 100 | Creates a project. | Project |
| 101 | Removes a project. | Project |
| 102 | Undoes removal. | Project |
| 103 | Edits a project’s details. | Project |
| 104 | Adds a member to a project. | Project |
| 105 | Removes a member from a project. | Project |
| 106 | Adds a member to an external team. | Project |
| 107 | Removes a member from an external team. | Project |
| 109 | Transfers a project to another organization. | Project |
| 110 | Adds an attachment. | Project |
| 111 | Removes an attachment. | Project |
| 112 | Archives an insight view. | Project |
| 113 | Unarchives an insight view. | Project |
| 114 | Adds a new tag. | Project |
| 115 | Removes a tag from a project. | Project |
| 116 | Sets a project start date. | Project |
| 117 | Clears a project start date. | Project |
| 118 | Adds an external team. | Project |
| 119 | Removes an external team. | Project |
| 120 | Sets a project due date. | Project |
| 121 | Clears a project due date. | Project |
| 122 | Exports a project. | Project |
| 123 | Imports into a project. | Project |
| 124 | Duplicates a project. | Project |
| 130 | Sets a project to public. | Project |
| 131 | Sets a project to private. | Project |
| 133 | Configures the GitHub integration. | Project |
| 134 | Changes a project member’s permission. | Project |
| 135 | Changes an external team member’s permission. | Project |
| 136 | Archives a project. | Project |
| 137 | Unarchives a project. | Project |
| 138 | Removes the GitHub integration. | Project |
| 139 | Adds a share link to a project. | Project |
| 140 | Removes a share link. | Project |
| 141 | Adds a new doc. | Project |
| 142 | Edits a doc. | Project |
| 143 | Removes a doc. | Project |
| 144 | Undoes doc removal. | Project |
| 145 | Edits a sublist. | Project |
| 146 | Adds a new sublist. | Project |
| 147 | Removes a sublist. | Project |
| 148 | Adds a new status. | Project |
| 149 | Removes a status. | Project |
| 150 | Enables the mailbox (Email-to-Quire). | Project |
| 151 | Disables the mailbox. | Project |
| 152 | Adds a custom field. | Project |
| 153 | Removes a custom field. | Project |
| 154 | Adds an approval category. | Project |
| 155 | Removes an approval category. | Project |
| 156 | Adds an attachment to a doc. | Project |
| 157 | Removes an attachment from a doc. | Project |
| 158 | Undoes sublist removal. | Project |
| 159 | Adds a chat channel. | Project |
| 160 | Edits a chat channel. | Project |
| 161 | Removes a chat channel. | Project |
| 162 | Undoes chat channel removal. | Project |
| 163 | Posts a message to a chat channel. | Project |
| 164 | Removes a message from a chat channel. | Project |
| 165 | Undoes message removal from a chat channel. | Project |
| 166 | Mentions a member in a chat message. | Project |
| 167 | Sets a sublist start date. | Project |
| 168 | Clears a sublist start date. | Project |
| 169 | Sets a sublist due date. | Project |
| 170 | Clears a sublist due date. | Project |
| 171 | Adds an insight view. | Project |
| 172 | Edits an insight view. | Project |
| 173 | Removes an insight view. | Project |
| 174 | Undoes insight view removal. | Project |
| 175 | Archives a sublist. | Project |
| 176 | Unarchives a sublist. | Project |
| 177 | Archives a document. | Project |
| 178 | Unarchives a document. | Project |
| 179 | Archives a chat channel. | Project |
| 180 | Unarchives a chat channel. | Project |
| 181 | Edits a chat message. | Project |
| 182 | Adds a field to an insight view of a project. | Project |
| 183 | Removes a field from an insight view of a project. | Project |
| 184 | Adds a dashboard. | Project |
| 185 | Edits a dashboard. | Project |
| 186 | Removes a dashboard. | Project |
| 187 | Undoes dashboard removal. | Project |
| 188 | Archives a dashboard. | Project |
| 189 | Unarchives a dashboard. | Project |
| 192 | Adds a reminder to a project. | Project |
| 193 | Edits a project's reminder. | Project |
| 194 | Removes a project's reminder. | Project |

**Notes**

- For types `116` and `120`, `value` is a string, as for types `9` and `38`.
- For types `192`, `193`, and `194`, `value` is the reminder, as `GET /reminder/{oid}` returns it — only its `oid` for `194`, since the reminder is gone.

---

## Organization-related activities

| Type | Description | `what` |
|--:|--|--|
| 204 | Adds a member to an organization. | Organization |
| 205 | Removes a member from an organization. | Organization |
