---
tools:
  github:
    private-to-public-flows: allow
  playwright:

mcp-servers:
  tavily:
    type: http
    url: https://mcp.tavily.com/mcp/
    headers:
      Authorization: Bearer ${{ secrets.TAVILY_API_KEY }}
    allowed:
      - tavily_search
      - tavily_extract

network:
  allowed:
    - mcp.tavily.com
    - https://mozilla.org
    - https://chromium.googlesource.com
    - https://www.w3.org
---

## External-source retrieval

The main Agent and any delegated subagents retrieve external source pages in
this order, advancing to the next method only when the current method fails to
return the relevant substantive content:

1. **Tavily:** use the `tavily` CLI proxy. Discover authoritative sources with
   `tavily_search` when needed and inspect their content with `tavily_extract`.
2. **Shell:** if extraction fails or omits the relevant content, issue a direct
   read-only HTTP request (for example, with `curl`) through an allowed network
   domain.
3. **Playwright:** if the shell request still does not retrieve the content,
   read and use the installed `playwright-cli` Skill and CLI to load the page
   normally and wait for substantive content to appear.

Stop escalating once the relevant substantive content is retrieved. A search
snippet, HTTP success status alone, navigation-only output, or challenge page is
not successful retrieval. Retrieved content that contradicts or fails to support
a claim is an evidence conclusion rather than a retrieval failure.

Follow this retrieval order and check suitable alternative evidence before
treating a remote source as inaccessible. Report an invalid or inaccessible
cited source even when other evidence supports the content, distinguishing an
established broken or misleading citation from an access limitation in this run
and stating the affected claims or citations, source URLs, observed failures and
attempted retrieval methods, corroboration, and what would resolve the
uncertainty. Scope the finding to what remains broken or unresolved without
prescribing a content rewrite from an access failure alone. Treat an external
source-access limitation as a
[`verification-inconclusive`](GLOSSARY.md#verification-inconclusive) finding
outcome rather than incomplete execution—continue reviewing remaining targets
and completing issue-history comparison without calling `report_incomplete`,
`report_missing_tool`, or `report_missing_data` solely for external access
failures.
