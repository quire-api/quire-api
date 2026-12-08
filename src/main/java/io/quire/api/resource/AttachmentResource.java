package io.quire.api.resource;

import io.swagger.annotations.*;

import javax.ws.rs.*;
import javax.ws.rs.core.Response;
import java.io.File;

@Path("/att")
@Api(
    value = "attachment",
    description = "Download a file stored in Quire: an attachment, or a file in a File field."
)
@Produces({"application/octet-stream"})
public class AttachmentResource {

    // Self-contained on purpose: an MCP agent sees only this endpoint.
    private static final String DOWNLOAD_NOTES =
        "Downloads the content of a file stored in Quire: an attachment of "
      + "a task, a comment or a project, or a file in a task's File custom "
      + "field.\n\n"
      + "**Where the URL comes from:** each entry of `attachments` (of a "
      + "task, a comment or a project), and each file in a task's File "
      + "custom field, has `name`, `length` (its size in bytes), `type` "
      + "(`2` = stored in Quire) and `url`, e.g.\n\n"
      + "`https://quire.io/att/Ta/sdcQOGgeUtyaFFzb9p0IwAgi/qfqVmUtC/report.pdf`\n\n"
      + "**Request:** insert `/api` after the host of that `url`, and send "
      + "a `GET` with your access token, as in any other call:\n\n"
      + "```\n"
      + "curl -H \"Authorization: Bearer {access_token}\" -o report.pdf \\\n"
      + "  https://quire.io/api/att/Ta/sdcQOGgeUtyaFFzb9p0IwAgi/qfqVmUtC/report.pdf\n"
      + "```\n\n"
      + "The four path values (`type`, `ownerOid`, `key`, `name`) are the "
      + "four parts of the `url` after `/att/`. Copy them as they are, still "
      + "percent-encoded: they can't be built from a task's OID or ID. There "
      + "is no request body and no query parameter. The call changes "
      + "nothing, so it is safe to repeat.\n\n"
      + "Only a `url` starting with `https://quire.io/att/` can be "
      + "downloaded this way. A file from an external storage (`type` `1` "
      + "Google Drive, `3` OneDrive, `4` Dropbox, `5` Box) links to that "
      + "service: download it there. An image embedded in a description or "
      + "a comment is not an attachment, and can't be downloaded this way.\n\n"
      + "**Response:** the file's bytes, not JSON. `Content-Type` is the "
      + "file's type (e.g. `application/pdf`), `Content-Length` its size, "
      + "and `Content-Disposition` its name. Don't read the body as text "
      + "unless `Content-Type` says it is text.\n\n"
      + "- A part of the file: send `Range`, e.g. `Range: bytes=0-1048575` "
      + "for the first 1 MiB. The response is `206` with `Content-Range`; "
      + "a range past the end of the file is `416`.\n"
      + "- A file you already have: send `If-None-Match` with the `ETag` of "
      + "an earlier response, or `If-Modified-Since`. The response is `304` "
      + "with no body.\n\n"
      + "**Errors** are JSON, as in any other call, e.g. "
      + "`{\"code\": 404, \"message\": \"Not found.\"}`:\n\n"
      + "- `403`: you can't read what the file belongs to (the task, the "
      + "comment or the project).\n"
      + "- `404`: no such file, or the path isn't an attachment's.\n"
      + "- `429`: over the rate limit, or 4 downloads with the same access "
      + "token are already running. Wait the seconds `Retry-After` gives.\n"
      + "- `502`: the file couldn't be read. Retry later.\n\n"
      + "A download counts as one call against the rate limit, whatever "
      + "the file's size.";

    @GET
    @Path("/{type}/{ownerOid}/{key}/{name}")
    @ApiOperation(
        value = "Download a file.",
        notes = DOWNLOAD_NOTES,
        response = File.class
    )
    @ApiResponses({
        @ApiResponse(code = 200, message = "OK — the file's content.", response = File.class),
        @ApiResponse(code = 206, message = "Partial Content — the part asked by `Range`."),
        @ApiResponse(code = 304, message = "Not Modified — the file is the one you have."),
        @ApiResponse(code = 403, message = "Forbidden — caller can't read what the file belongs to."),
        @ApiResponse(code = 404, message = "Not Found — no such file, or not the URL of a file stored in Quire."),
        @ApiResponse(code = 416, message = "Range Not Satisfiable — `Range` is past the end of the file."),
        @ApiResponse(code = 429, message = "Too Many Requests — over the rate limit, or 4 downloads with this token already running."),
        @ApiResponse(code = 502, message = "Bad Gateway — the file couldn't be read. Retry later.")
    })
    public Response downloadFile(
        @ApiParam(value = "1st part of the file's `url` after `/att/`: the type of "
                + "what the file belongs to, e.g. `Ta` (task), `Co` (comment), "
                + "`Pr` (project). Copy it from the `url`.",
            example = "Ta", required = true)
        @PathParam("type") String type,

        @ApiParam(value = "2nd part of the file's `url` after `/att/`: the OID of "
                + "what the file belongs to. It may differ from the OID of the "
                + "task or comment that lists the file, so copy it from the `url`.",
            example = "sdcQOGgeUtyaFFzb9p0IwAgi", required = true)
        @PathParam("ownerOid") String ownerOid,

        @ApiParam(value = "3rd part of the file's `url` after `/att/`: the file's "
                + "key. Copy it from the `url`.",
            example = "qfqVmUtC", required = true)
        @PathParam("key") String key,

        @ApiParam(value = "Last part of the file's `url`: the file name, "
                + "percent-encoded as in the `url`, e.g. `My%20Report.pdf`. "
                + "Copy it as it is.",
            example = "report.pdf", required = true)
        @PathParam("name") String name
    ) { return null; }
}
