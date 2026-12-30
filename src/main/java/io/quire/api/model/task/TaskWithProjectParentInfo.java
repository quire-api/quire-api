package io.quire.api.model.task;

import io.quire.api.model.project.ProjectRef;
import io.swagger.annotations.*;

public class TaskWithProjectParentInfo extends TaskWithParentInfo {

  @ApiModelProperty(
      value = "The project to which this task belongs.",
      position = 81
  )
  public ProjectRef getProject() { return null; }
}
