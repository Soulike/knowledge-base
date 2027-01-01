# Diagrams in Azure DevOps pull request descriptions

## Scope

This document defines PNG publication guidance for diagrams in Azure DevOps pull
request descriptions, the supporting attachment and Markdown image-embedding
contracts, and verification boundaries for reviewer visibility.

## When to update

Update this document when Azure DevOps changes diagram rendering in pull request
descriptions, attachment upload or download behavior, or Markdown image
embedding, or when new evidence changes the tested syntax or environment scope.

## Publish PNG attachments

Publish diagrams in Azure DevOps PR descriptions as PNG attachments so rendering
does not depend on native Mermaid support: keep Mermaid as editable source,
render locally to PNG, inspect the image before uploading it to the target PR,
and embed the returned download URL in Markdown image syntax (for example,
`![Architecture before the change](ATTACHMENT_DOWNLOAD_URL)`). A local PNG path
is inaccessible to reviewers.

Microsoft's
[image guidance](https://learn.microsoft.com/en-us/azure/devops/project/wiki/markdown-guidance?view=azure-devops#images)
lists pull requests among surfaces supporting Markdown images. The
[PR attachment creation API](https://learn.microsoft.com/en-us/rest/api/azure/devops/git/pull-request-attachments/create?view=azure-devops-rest-7.1)
accepts a binary upload with media type `application/octet-stream` and returns
an attachment object whose `url` downloads the attachment.

## Verify the description reviewers see

Check the displayed PR description after saving to confirm diagrams are visible
and readable in the reviewer's access context; when direct inspection is
unavailable, distinguish reader confirmation from an unobserved outcome.

Keep verification boundaries distinct: local visual inspection checks the
generated PNG, downloading and comparing the attachment checks its content, and
reading back the description checks stored Markdown. None of those alone proves
that the PR page rendered the image for its readers.

## Basis for the PNG recommendation

A [contribution report verified on 2026-10-16](https://github.com/Soulike/knowledge-base/issues/186)
records fenced `mermaid` blocks rendering as source code in a PR description,
while locally inspected PNGs uploaded as PR attachments, downloaded and compared
with the originals, and embedded in the description were confirmed visible by
reader feedback. The report does not identify Azure DevOps Services versus
Server or a product version, and other Mermaid syntaxes were untested.

Microsoft's
[Sprint 274 release notes](https://learn.microsoft.com/en-us/azure/devops/release-notes/2026/wiki/sprint-274-update)
announced standard fenced Mermaid support for Markdown editors, explicitly
mentioning PRs. This guidance chooses PNG for publication reliability without
claiming that every Azure DevOps deployment lacks native Mermaid support.
