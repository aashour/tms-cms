# UI string keys

Seeded by `src/seed/ui-strings.ts` from `src/seed/ui-strings.json` (copy of tms-web src/i18n/messages/{en,ar}.json at 23713e7). 537 keys, 21 modules, ar + en, drafts for business review; `module` is the first key segment. Keys are what tms-web calls: never rename or reuse one (`.claude/rules/content-model.md`).

Business review (governance terms, Arabic kept as tms-web has it, not re-translated): `roles.*`, `task.state.*`, `task.priority.*`, `task.sla.*`, `actions.guard.*`, `admin.delegations.scope.*`, `meta.*`, `shell.org`.

## meta (2)
`meta.title`, `meta.description`

## shell (15)
`shell.brand`, `shell.org`, `shell.role`, `shell.notifications`, `shell.noNotifications`, `shell.allNotifications`, `shell.switchLocale`, `shell.switchLocaleShort`, `shell.logout`, `shell.prototype`, `shell.signedInWith`, `shell.loading`, `shell.meError`, `shell.save`, `shell.cancel`

## nav (18)
`nav.leadership`, `nav.tasksGroup`, `nav.governance`, `nav.correspondence`, `nav.reportsAdmin`, `nav.governor`, `nav.dashboard`, `nav.tasks`, `nav.timeline`, `nav.create`, `nav.extensions`, `nav.blockers`, `nav.delegations`, `nav.inbox`, `nav.emails`, `nav.reports`, `nav.audit`, `nav.admin`

## roles (7)
`roles.GovernorOffice`, `roles.SectorHead`, `roles.DepartmentManager`, `roles.SectionHead`, `roles.Employee`, `roles.SystemAdmin`, `roles.Auditor`

## forbidden (4)
`forbidden.code`, `forbidden.title`, `forbidden.body`, `forbidden.back`

## task (34)
`task.state.Draft`, `task.state.Assigned`, `task.state.Waiting`, `task.state.Ready`, `task.state.InProgress`, `task.state.Suspended`, `task.state.UnderReview`, `task.state.Closed`, `task.state.Withdrawn`, `task.priority.Critical`, `task.priority.Urgent`, `task.priority.Normal`, `task.sla.Running`, `task.sla.Frozen`, `task.sla.Stopped`, `task.sla.AtRisk`, `task.sla.Breached`, `task.source.Manual`, `task.source.Muamalat`, `task.source.Email`, `task.role.Owner`, `task.role.Contributor`, `task.role.Observer`, `task.depType.FS`, `task.depType.SS`, `task.depType.FF`, `task.decision.Pending`, `task.decision.Approved`, `task.decision.ChangesRequested`, `task.blocked`, `task.due`, `task.progress`, `task.slaConsumed`, `task.subtaskOf`

## board (22)
`board.title`, `board.subtitle`, `board.view.mine`, `board.view.team`, `board.view.observing`, `board.view.all`, `board.priorityLabel`, `board.anyPriority`, `board.stateLabel`, `board.anyState`, `board.overdue`, `board.search`, `board.searchPlaceholder`, `board.apply`, `board.clear`, `board.empty`, `board.error`, `board.nextPage`, `board.firstPage`, `board.newTask`, `board.timeline`, `board.count`

## detail (66)
`detail.back`, `detail.notFound`, `detail.forbidden`, `detail.error`, `detail.sectionError`, `detail.readOnly`, `detail.bannerBlocked`, `detail.bannerSuspended`, `detail.bannerWithdrawn`, `detail.bannerClosed`, `detail.details`, `detail.subtasks`, `detail.roles`, `detail.dependencies`, `detail.deliverables`, `detail.time`, `detail.history`, `detail.description`, `detail.source`, `detail.correspondence`, `detail.category`, `detail.sector`, `detail.creator`, `detail.owner`, `detail.plannedStart`, `detail.extensions`, `detail.extensionsValue`, `detail.weightedProgress`, `detail.primary`, `detail.until`, `detail.dependsOn`, `detail.blocks`, `detail.lag`, `detail.version`, `detail.submittedBy`, `detail.reviewer`, `detail.totalTime`, `detail.hours`, `detail.noSubtasks`, `detail.noRoles`, `detail.noDependencies`, `detail.noDeliverables`, `detail.noTime`, `detail.noHistory`, `detail.historyTruncated`, `detail.actorType.User`, `detail.actorType.Workflow`, `detail.actorType.Rule`, `detail.actorType.System`, `detail.action.TaskCreated`, `detail.action.TaskAssigned`, `detail.action.TaskStarted`, `detail.action.TaskSuspended`, `detail.action.TaskResumed`, `detail.action.TaskClosed`, `detail.action.TaskWithdrawn`, `detail.action.BlockerRaised`, `detail.action.BlockerResolved`, `detail.action.SlaBreached`, `detail.action.ClosureRequested`, `detail.action.ExtensionRequested`, `detail.action.ExtensionApproved`, `detail.action.ExtensionRejected`, `detail.action.DeliverableSubmitted`, `detail.action.DeliverableApproved`, `detail.action.DeliverableChangesRequested`

## actions (33)
`actions.title`, `actions.none`, `actions.label.assign`, `actions.label.start`, `actions.label.suspend`, `actions.label.resume`, `actions.label.submitForClosure`, `actions.label.close`, `actions.label.withdraw`, `actions.confirm`, `actions.reason`, `actions.reasonHint`, `actions.reasonRequired`, `actions.submit`, `actions.done`, `actions.rejected`, `actions.guardLine`, `actions.guard.G1`, `actions.guard.G2`, `actions.guard.G3`, `actions.guard.G4`, `actions.guard.G5`, `actions.guard.G6`, `actions.guard.G7`, `actions.conflict`, `actions.reload`, `actions.forbidden`, `actions.generic`, `actions.network`, `actions.reference`, `actions.dismiss`, `actions.assignTo`, `actions.keepOwner`

## ext (24)
`ext.title`, `ext.none`, `ext.used`, `ext.request`, `ext.proposedDue`, `ext.originalDue`, `ext.timeZoneHint`, `ext.justification`, `ext.required`, `ext.sequence`, `ext.arrow`, `ext.approver`, `ext.decision.Pending`, `ext.decision.Approved`, `ext.decision.Rejected`, `ext.approve`, `ext.reject`, `ext.approveNote`, `ext.rejectReason`, `ext.rejectReasonRequired`, `ext.approvalsTitle`, `ext.approvalsSubtitle`, `ext.approvalsEmpty`, `ext.approvalsError`

## blk (25)
`blk.title`, `blk.none`, `blk.raise`, `blk.resolve`, `blk.active`, `blk.resolved`, `blk.type`, `blk.typeInternal`, `blk.typeExternal`, `blk.category`, `blk.choose`, `blk.causingParty`, `blk.description`, `blk.evidence`, `blk.evidenceHint`, `blk.required`, `blk.uploadFailed`, `blk.uploadTooLarge`, `blk.uploadEmpty`, `blk.uploadNoLength`, `blk.note`, `blk.raisedBy`, `blk.resolvedBy`, `blk.frozenFor`, `blk.evidenceCount`

## dlv (19)
`dlv.submit`, `dlv.file`, `dlv.fileHint`, `dlv.fileRequired`, `dlv.summary`, `dlv.uploadFailed`, `dlv.uploadTooLarge`, `dlv.uploadEmpty`, `dlv.uploadNoLength`, `dlv.approve`, `dlv.requestChanges`, `dlv.approveNote`, `dlv.changesNotes`, `dlv.changesNotesRequired`, `dlv.scanning`, `dlv.scan.Pending`, `dlv.scan.Clean`, `dlv.scan.Infected`, `dlv.scan.Failed`

## corr (18)
`corr.title`, `corr.sync`, `corr.syncing`, `corr.syncStarted`, `corr.syncForbidden`, `corr.syncTooSoon`, `corr.syncFailed`, `corr.loading`, `corr.loadFailed`, `corr.forbidden`, `corr.empty`, `corr.no`, `corr.date`, `corr.subject`, `corr.boundTo`, `corr.actions`, `corr.convert`, `corr.convertConfirm`

## chat (17)
`chat.title`, `chat.state.connecting`, `chat.state.live`, `chat.state.reconnecting`, `chat.state.offline`, `chat.retry`, `chat.empty`, `chat.loadError`, `chat.readOnly`, `chat.message`, `chat.mention`, `chat.choose`, `chat.send`, `chat.sending`, `chat.sendFailed`, `chat.network`, `chat.mentioned`

## dash (18)
`dash.my.title`, `dash.my.subtitle`, `dash.my.series`, `dash.governor.title`, `dash.governor.subtitle`, `dash.governor.series`, `dash.counter.openTasks`, `dash.counter.overdue`, `dash.counter.atRisk`, `dash.counter.blocked`, `dash.counter.pendingApprovals`, `dash.counter.critical`, `dash.counter.breached`, `dash.counter.pendingExtensions`, `dash.generatedAt`, `dash.empty`, `dash.error`, `dash.forbidden`

## reports (15)
`reports.title`, `reports.subtitle`, `reports.kind.sla-compliance`, `reports.kind.workload`, `reports.kind.blockers`, `reports.kind.extensions`, `reports.kind.time`, `reports.blockersTitle`, `reports.blockersSubtitle`, `reports.empty`, `reports.error`, `reports.forbidden`, `reports.truncated`, `reports.yes`, `reports.no`

## timeline (12)
`timeline.title`, `timeline.subtitle`, `timeline.gantt`, `timeline.calendar`, `timeline.task`, `timeline.critical`, `timeline.criticalHint`, `timeline.weekendNote`, `timeline.empty`, `timeline.error`, `timeline.forbidden`, `timeline.calendarError`

## admin (101)
`admin.title`, `admin.subtitle`, `admin.section.users`, `admin.section.rules`, `admin.section.templates`, `admin.section.delegations`, `admin.section.config`, `admin.forbidden`, `admin.error`, `admin.users.title`, `admin.users.search`, `admin.users.searchButton`, `admin.users.empty`, `admin.users.name`, `admin.users.email`, `admin.users.unit`, `admin.rules.title`, `admin.rules.create`, `admin.rules.edit`, `admin.rules.name`, `admin.rules.scope`, `admin.rules.trigger`, `admin.rules.conditions`, `admin.rules.conditionsHint`, `admin.rules.actions`, `admin.rules.actionsHint`, `admin.rules.newVersion`, `admin.rules.invalidJson`, `admin.rules.activate`, `admin.rules.deactivate`, `admin.rules.activateConfirm`, `admin.rules.dryRun`, `admin.rules.dryRunConfirm`, `admin.rules.dryRunResult`, `admin.rules.empty`, `admin.rules.version`, `admin.rules.status`, `admin.rules.active`, `admin.rules.inactive`, `admin.rules.updated`, `admin.rules.actionsCol`, `admin.templates.title`, `admin.templates.readOnly`, `admin.templates.empty`, `admin.templates.weight`, `admin.templates.offset`, `admin.delegations.create`, `admin.delegations.delegate`, `admin.delegations.delegator`, `admin.delegations.scopes`, `admin.delegations.scope.View`, `admin.delegations.scope.Act`, `admin.delegations.scope.ExtensionApproval`, `admin.delegations.start`, `admin.delegations.end`, `admin.delegations.endNow`, `admin.delegations.endConfirm`, `admin.delegations.keepsRights`, `admin.delegations.required`, `admin.delegations.empty`, `admin.delegations.period`, `admin.delegations.status`, `admin.delegations.active`, `admin.delegations.ended`, `admin.delegations.upcoming`, `admin.delegations.allTitle`, `admin.delegations.myTitle`, `admin.delegations.mySubtitle`, `admin.delegations.given`, `admin.delegations.received`, `admin.config.matrix`, `admin.config.parameters`, `admin.config.calendar`, `admin.config.saveMatrix`, `admin.config.saveParameters`, `admin.config.saveCalendar`, `admin.config.auditedConfirm`, `admin.config.save`, `admin.config.category`, `admin.config.hoursUnit`, `admin.config.matrixHint`, `admin.config.param.reminderThresholdPercent`, `admin.config.param.escalationIntervalBusinessDays`, `admin.config.param.extensionCap`, `admin.config.param.blockerEscalationBusinessDays`, `admin.config.param.unlinkedCorrespondenceBusinessDays`, `admin.config.param.unlinkedCorrespondenceHint`, `admin.config.param.escalationTopLevel`, `admin.config.weekend`, `admin.config.day.Sunday`, `admin.config.day.Monday`, `admin.config.day.Tuesday`, `admin.config.day.Wednesday`, `admin.config.day.Thursday`, `admin.config.day.Friday`, `admin.config.day.Saturday`, `admin.config.workStart`, `admin.config.workEnd`, `admin.config.holidays`, `admin.config.holidaysHint`, `admin.config.timeZone`

## audit (28)
`audit.title`, `audit.subtitle`, `audit.entityType`, `audit.entityId`, `audit.actor`, `audit.anyActor`, `audit.action`, `audit.from`, `audit.to`, `audit.apply`, `audit.clear`, `audit.verifyOk`, `audit.verifyBroken`, `audit.verifyBrokenNoSeq`, `audit.verifiedAt`, `audit.records`, `audit.headHash`, `audit.verifyError`, `audit.seq`, `audit.at`, `audit.entity`, `audit.correlation`, `audit.empty`, `audit.error`, `audit.forbidden`, `audit.next`, `audit.first`, `audit.delegated`

## notif (29)
`notif.title`, `notif.unreadCount`, `notif.unread`, `notif.onlyUnread`, `notif.markRead`, `notif.markAllRead`, `notif.openTask`, `notif.empty`, `notif.error`, `notif.loading`, `notif.loadMore`, `notif.retry`, `notif.severity.Info`, `notif.severity.Warning`, `notif.severity.Critical`, `notif.prefs.title`, `notif.prefs.channel`, `notif.prefs.inApp`, `notif.prefs.email`, `notif.prefs.sms`, `notif.prefs.smsHint`, `notif.prefs.critical`, `notif.prefs.criticalHint`, `notif.prefs.locale`, `notif.prefs.save`, `notif.prefs.saved`, `notif.prefs.error`, `notif.prefs.ar`, `notif.prefs.en`

## create (30)
`create.title`, `create.intro`, `create.lookupError`, `create.rejected`, `create.fixFields`, `create.choose`, `create.datesHint`, `create.noTemplate`, `create.templateOption`, `create.assignee`, `create.anyUnit`, `create.searchPeople`, `create.noOwner`, `create.ownerHint`, `create.peopleLoading`, `create.peopleEmpty`, `create.peopleError`, `create.submit`, `create.creating`, `create.f.title`, `create.f.description`, `create.f.priority`, `create.f.category`, `create.f.plannedStart`, `create.f.dueAt`, `create.f.templateId`, `create.f.assigneeOrgUnit`, `create.f.ownerOid`, `create.f.parentId`, `create.f.muamalatCorrespondenceNo`
