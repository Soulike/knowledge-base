# Knowledge-base plugins

The Knowledge plugins under `plugins/<plugin-name>/` combine authoritative
Knowledge with installed Skill entrypoints that either execute user work or
route the understanding required for it.

## Language

**Knowledge**:
Independently maintained understanding with a concrete reading reason arising
from the user's work, subject, or current material. A **Workflow Skill** or
**Handbook** may route to **Knowledge** without owning its subject
responsibility.

**Workflow Skill**:
An Agent Skill that owns a user task's decisions, actions, failure and stopping
behavior, outputs, and completion criteria.

**Handbook**:
A curated reading-route document for a universal working foundation, user task
family, technical domain, or stable platform context. It owns selection and
required-reading obligations for canonical **Knowledge** or shared foundation
references, but does not own the user's task procedure or completion.

**Handbook Skill**:
An installed Agent Skill entrypoint that exposes a single **Handbook** directly
or exposes a **Handbook directory** routing multiple Skill-local packaged
domain **Handbooks**. The always-installed base `knowledge-base` plugin's
`handbooks` entrypoint combines its universal working foundation with its
**Handbook directory**, whereas optional multi-domain sibling plugins adopt a
**Handbook directory** without duplicating that universal working foundation.

**Handbook directory**:
A runtime routing table inside a multi-domain **Handbook Skill** that maps
observable work, material, language, platform, or task stage to its packaged
domain **Handbooks**.
_Avoid_: Handbook catalog

**Skill reference**:
Supporting material selected by a Skill step, or a shared foundation reference
routed by the universal working foundation. Its responsibility and lifecycle
follow that selecting behavior; sharing it among Skills does not create an
independent **Knowledge** reading responsibility.

**Knowledge Catalog**:
The complete maintenance inventory at each plugin's `knowledge/index.md` (such
as the base plugin's
[knowledge/index.md](plugins/knowledge-base/knowledge/index.md)), listing every
**Knowledge** leaf in that plugin and its Knowledge Type. The
**Knowledge Catalog** does not select runtime reading; installed
**Handbook Skills** and **Workflow Skills** own those routes.
