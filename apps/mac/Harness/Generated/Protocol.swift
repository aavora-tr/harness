// Generated from the protocol's JSON Schema by scripts/gen-swift.mjs.
// Do not edit: run `make swift-types` after changing packages/protocol.
// Definitions: 102. Codable types: 111.
// This file was generated from JSON Schema using quicktype, do not modify it directly.
// To parse the JSON, add this file to your project and do:
//
//   let purpleProtocol = try PurpleProtocol(json)

import Foundation

// MARK: - PurpleProtocol
public struct PurpleProtocol: Codable {
    public let agentInfo: AgentInfo
    public let approval: Approval
    public let approvalDecideParams: ApprovalDecideParams
    public let approvalDecideResult: ApprovalDecideResult
    public let approvalPendingParams: ApprovalPendingParams?
    public let approvalPendingResult: ApprovalPendingResult
    public let catalogAgentsParams: CatalogAgentsParams?
    public let catalogAgentsResult: CatalogAgentsResult
    public let catalogCommandsParams: CatalogCommandsParams?
    public let catalogCommandsResult: CatalogCommandsResult
    public let catalogFilesParams: CatalogFilesParams
    public let catalogFilesResult: CatalogFilesResult
    public let commandInfo: CommandInfo
    public let daemonStatusParams: DaemonStatusParams?
    public let daemonStatusResult: DaemonStatusResult
    public let doctorRunParams: DoctorRunParams?
    public let doctorRunResult: DoctorRunResult
    public let doctorCheck: DoctorCheck
    public let harnessEvent: HarnessEvent
    public let integration: Integration
    public let integrationApproveToolsParams: IntegrationApproveToolsParams
    public let integrationApproveToolsResult: IntegrationApproveToolsResult
    public let integrationConnectParams: IntegrationConnectParams
    public let integrationConnectResult: IntegrationConnectResult
    public let integrationDisconnectParams: IntegrationDisconnectParams
    public let integrationDisconnectResult: IntegrationDisconnectResult
    public let integrationListParams: IntegrationListParams?
    public let integrationListResult: IntegrationListResult
    public let integrationSkipParams: IntegrationSkipParams
    public let integrationSkipResult: IntegrationSkipResult
    public let integrationTestParams: IntegrationTestParams
    public let integrationTestResult: IntegrationTestResult
    public let integrationToolsParams: IntegrationToolsParams
    public let integrationToolsResult: IntegrationToolsResult
    public let invalidAgent: InvalidAgent
    public let mcpToolInfo: MCPToolInfo
    public let modelSetAuthParams: ModelSetAuthParams
    public let modelSetAuthResult: ModelSetAuthResult
    public let notifyApprovalRequested: NotifyApprovalRequested
    public let notifyApprovalResolved: NotifyApprovalResolved
    public let notifyBadgeChanged: NotifyBadgeChanged
    public let notifyCatalogChanged: NotifyCatalogChanged
    public let notifyDoctorResult: NotifyDoctorResult
    public let notifyEventAppended: NotifyEventAppended
    public let notifyIntegrationStatus: NotifyIntegrationStatus
    public let notifyNotify: NotifyNotify
    public let notifySessionUpdated: NotifySessionUpdated
    public let onboardingCompleteParams: OnboardingCompleteParams?
    public let onboardingCompleteResult: OnboardingCompleteResult
    public let onboardingResetParams: OnboardingResetParams?
    public let onboardingResetResult: OnboardingResetResult
    public let onboardingSetStepParams: OnboardingSetStepParams
    public let onboardingSetStepResult: OnboardingSetStepResult
    public let onboardingStateParams: OnboardingStateParams?
    public let onboardingStateResult: OnboardingStateResult
    public let onboardingState: OnboardingState
    public let oncallGradeParams: OncallGradeParams
    public let oncallGradeResult: OncallGradeResult
    public let oncallMetricsParams: OncallMetricsParams?
    public let oncallMetricsResult: OncallMetricsResult
    public let oncallSetEnabledParams: OncallSetEnabledParams
    public let oncallSetEnabledResult: OncallSetEnabledResult
    public let oncallSimulateIncidentParams: OncallSimulateIncidentParams
    public let oncallSimulateIncidentResult: OncallSimulateIncidentResult
    public let policy: Policy
    public let policyGetParams: PolicyGetParams?
    public let policyGetResult: PolicyGetResult
    public let policySetParams: PolicySetParams
    public let policySetResult: PolicySetResult
    public let projectAddParams: ProjectAddParams
    public let projectAddResult: ProjectAddResult
    public let projectListParams: ProjectListParams?
    public let projectListResult: ProjectListResult
    public let projectRemoveParams: ProjectRemoveParams
    public let projectRemoveResult: ProjectRemoveResult
    public let projectInfo: ProjectInfo
    public let session: Session
    public let sessionCloseParams: SessionCloseParams
    public let sessionCloseResult: SessionCloseResult
    public let sessionCreateParams: SessionCreateParams
    public let sessionCreateResult: SessionCreateResult
    public let sessionDiffParams: SessionDiffParams
    public let sessionDiffResult: SessionDiffResult
    public let sessionGetParams: SessionGetParams
    public let sessionGetResult: SessionGetResult
    public let sessionHistoryParams: SessionHistoryParams
    public let sessionHistoryResult: SessionHistoryResult
    public let sessionInterruptParams: SessionInterruptParams
    public let sessionInterruptResult: SessionInterruptResult
    public let sessionListParams: SessionListParams?
    public let sessionListResult: SessionListResult
    public let sessionReopenParams: SessionReopenParams
    public let sessionReopenResult: SessionReopenResult
    public let sessionSendParams: SessionSendParams
    public let sessionSendResult: SessionSendResult
    public let terminalOpenParams: TerminalOpenParams
    public let terminalOpenResult: TerminalOpenResult
    public let terminalReleaseParams: TerminalReleaseParams
    public let terminalReleaseResult: TerminalReleaseResult
    public let timelineListParams: TimelineListParams?
    public let timelineListResult: TimelineListResult
    public let triageResult: TriageResult

    public enum CodingKeys: String, CodingKey {
        case agentInfo = "AgentInfo"
        case approval = "Approval"
        case approvalDecideParams = "approval_decide_params"
        case approvalDecideResult = "approval_decide_result"
        case approvalPendingParams = "approval_pending_params"
        case approvalPendingResult = "approval_pending_result"
        case catalogAgentsParams = "catalog_agents_params"
        case catalogAgentsResult = "catalog_agents_result"
        case catalogCommandsParams = "catalog_commands_params"
        case catalogCommandsResult = "catalog_commands_result"
        case catalogFilesParams = "catalog_files_params"
        case catalogFilesResult = "catalog_files_result"
        case commandInfo = "CommandInfo"
        case daemonStatusParams = "daemon_status_params"
        case daemonStatusResult = "daemon_status_result"
        case doctorRunParams = "doctor_run_params"
        case doctorRunResult = "doctor_run_result"
        case doctorCheck = "DoctorCheck"
        case harnessEvent = "HarnessEvent"
        case integration = "Integration"
        case integrationApproveToolsParams = "integration_approveTools_params"
        case integrationApproveToolsResult = "integration_approveTools_result"
        case integrationConnectParams = "integration_connect_params"
        case integrationConnectResult = "integration_connect_result"
        case integrationDisconnectParams = "integration_disconnect_params"
        case integrationDisconnectResult = "integration_disconnect_result"
        case integrationListParams = "integration_list_params"
        case integrationListResult = "integration_list_result"
        case integrationSkipParams = "integration_skip_params"
        case integrationSkipResult = "integration_skip_result"
        case integrationTestParams = "integration_test_params"
        case integrationTestResult = "integration_test_result"
        case integrationToolsParams = "integration_tools_params"
        case integrationToolsResult = "integration_tools_result"
        case invalidAgent = "InvalidAgent"
        case mcpToolInfo = "McpToolInfo"
        case modelSetAuthParams = "model_setAuth_params"
        case modelSetAuthResult = "model_setAuth_result"
        case notifyApprovalRequested = "notify_approval_requested"
        case notifyApprovalResolved = "notify_approval_resolved"
        case notifyBadgeChanged = "notify_badge_changed"
        case notifyCatalogChanged = "notify_catalog_changed"
        case notifyDoctorResult = "notify_doctor_result"
        case notifyEventAppended = "notify_event_appended"
        case notifyIntegrationStatus = "notify_integration_status"
        case notifyNotify = "notify_notify"
        case notifySessionUpdated = "notify_session_updated"
        case onboardingCompleteParams = "onboarding_complete_params"
        case onboardingCompleteResult = "onboarding_complete_result"
        case onboardingResetParams = "onboarding_reset_params"
        case onboardingResetResult = "onboarding_reset_result"
        case onboardingSetStepParams = "onboarding_setStep_params"
        case onboardingSetStepResult = "onboarding_setStep_result"
        case onboardingStateParams = "onboarding_state_params"
        case onboardingStateResult = "onboarding_state_result"
        case onboardingState = "OnboardingState"
        case oncallGradeParams = "oncall_grade_params"
        case oncallGradeResult = "oncall_grade_result"
        case oncallMetricsParams = "oncall_metrics_params"
        case oncallMetricsResult = "oncall_metrics_result"
        case oncallSetEnabledParams = "oncall_setEnabled_params"
        case oncallSetEnabledResult = "oncall_setEnabled_result"
        case oncallSimulateIncidentParams = "oncall_simulateIncident_params"
        case oncallSimulateIncidentResult = "oncall_simulateIncident_result"
        case policy = "Policy"
        case policyGetParams = "policy_get_params"
        case policyGetResult = "policy_get_result"
        case policySetParams = "policy_set_params"
        case policySetResult = "policy_set_result"
        case projectAddParams = "project_add_params"
        case projectAddResult = "project_add_result"
        case projectListParams = "project_list_params"
        case projectListResult = "project_list_result"
        case projectRemoveParams = "project_remove_params"
        case projectRemoveResult = "project_remove_result"
        case projectInfo = "ProjectInfo"
        case session = "Session"
        case sessionCloseParams = "session_close_params"
        case sessionCloseResult = "session_close_result"
        case sessionCreateParams = "session_create_params"
        case sessionCreateResult = "session_create_result"
        case sessionDiffParams = "session_diff_params"
        case sessionDiffResult = "session_diff_result"
        case sessionGetParams = "session_get_params"
        case sessionGetResult = "session_get_result"
        case sessionHistoryParams = "session_history_params"
        case sessionHistoryResult = "session_history_result"
        case sessionInterruptParams = "session_interrupt_params"
        case sessionInterruptResult = "session_interrupt_result"
        case sessionListParams = "session_list_params"
        case sessionListResult = "session_list_result"
        case sessionReopenParams = "session_reopen_params"
        case sessionReopenResult = "session_reopen_result"
        case sessionSendParams = "session_send_params"
        case sessionSendResult = "session_send_result"
        case terminalOpenParams = "terminal_open_params"
        case terminalOpenResult = "terminal_open_result"
        case terminalReleaseParams = "terminal_release_params"
        case terminalReleaseResult = "terminal_release_result"
        case timelineListParams = "timeline_list_params"
        case timelineListResult = "timeline_list_result"
        case triageResult = "TriageResult"
    }

    public init(agentInfo: AgentInfo, approval: Approval, approvalDecideParams: ApprovalDecideParams, approvalDecideResult: ApprovalDecideResult, approvalPendingParams: ApprovalPendingParams?, approvalPendingResult: ApprovalPendingResult, catalogAgentsParams: CatalogAgentsParams?, catalogAgentsResult: CatalogAgentsResult, catalogCommandsParams: CatalogCommandsParams?, catalogCommandsResult: CatalogCommandsResult, catalogFilesParams: CatalogFilesParams, catalogFilesResult: CatalogFilesResult, commandInfo: CommandInfo, daemonStatusParams: DaemonStatusParams?, daemonStatusResult: DaemonStatusResult, doctorRunParams: DoctorRunParams?, doctorRunResult: DoctorRunResult, doctorCheck: DoctorCheck, harnessEvent: HarnessEvent, integration: Integration, integrationApproveToolsParams: IntegrationApproveToolsParams, integrationApproveToolsResult: IntegrationApproveToolsResult, integrationConnectParams: IntegrationConnectParams, integrationConnectResult: IntegrationConnectResult, integrationDisconnectParams: IntegrationDisconnectParams, integrationDisconnectResult: IntegrationDisconnectResult, integrationListParams: IntegrationListParams?, integrationListResult: IntegrationListResult, integrationSkipParams: IntegrationSkipParams, integrationSkipResult: IntegrationSkipResult, integrationTestParams: IntegrationTestParams, integrationTestResult: IntegrationTestResult, integrationToolsParams: IntegrationToolsParams, integrationToolsResult: IntegrationToolsResult, invalidAgent: InvalidAgent, mcpToolInfo: MCPToolInfo, modelSetAuthParams: ModelSetAuthParams, modelSetAuthResult: ModelSetAuthResult, notifyApprovalRequested: NotifyApprovalRequested, notifyApprovalResolved: NotifyApprovalResolved, notifyBadgeChanged: NotifyBadgeChanged, notifyCatalogChanged: NotifyCatalogChanged, notifyDoctorResult: NotifyDoctorResult, notifyEventAppended: NotifyEventAppended, notifyIntegrationStatus: NotifyIntegrationStatus, notifyNotify: NotifyNotify, notifySessionUpdated: NotifySessionUpdated, onboardingCompleteParams: OnboardingCompleteParams?, onboardingCompleteResult: OnboardingCompleteResult, onboardingResetParams: OnboardingResetParams?, onboardingResetResult: OnboardingResetResult, onboardingSetStepParams: OnboardingSetStepParams, onboardingSetStepResult: OnboardingSetStepResult, onboardingStateParams: OnboardingStateParams?, onboardingStateResult: OnboardingStateResult, onboardingState: OnboardingState, oncallGradeParams: OncallGradeParams, oncallGradeResult: OncallGradeResult, oncallMetricsParams: OncallMetricsParams?, oncallMetricsResult: OncallMetricsResult, oncallSetEnabledParams: OncallSetEnabledParams, oncallSetEnabledResult: OncallSetEnabledResult, oncallSimulateIncidentParams: OncallSimulateIncidentParams, oncallSimulateIncidentResult: OncallSimulateIncidentResult, policy: Policy, policyGetParams: PolicyGetParams?, policyGetResult: PolicyGetResult, policySetParams: PolicySetParams, policySetResult: PolicySetResult, projectAddParams: ProjectAddParams, projectAddResult: ProjectAddResult, projectListParams: ProjectListParams?, projectListResult: ProjectListResult, projectRemoveParams: ProjectRemoveParams, projectRemoveResult: ProjectRemoveResult, projectInfo: ProjectInfo, session: Session, sessionCloseParams: SessionCloseParams, sessionCloseResult: SessionCloseResult, sessionCreateParams: SessionCreateParams, sessionCreateResult: SessionCreateResult, sessionDiffParams: SessionDiffParams, sessionDiffResult: SessionDiffResult, sessionGetParams: SessionGetParams, sessionGetResult: SessionGetResult, sessionHistoryParams: SessionHistoryParams, sessionHistoryResult: SessionHistoryResult, sessionInterruptParams: SessionInterruptParams, sessionInterruptResult: SessionInterruptResult, sessionListParams: SessionListParams?, sessionListResult: SessionListResult, sessionReopenParams: SessionReopenParams, sessionReopenResult: SessionReopenResult, sessionSendParams: SessionSendParams, sessionSendResult: SessionSendResult, terminalOpenParams: TerminalOpenParams, terminalOpenResult: TerminalOpenResult, terminalReleaseParams: TerminalReleaseParams, terminalReleaseResult: TerminalReleaseResult, timelineListParams: TimelineListParams?, timelineListResult: TimelineListResult, triageResult: TriageResult) {
        self.agentInfo = agentInfo
        self.approval = approval
        self.approvalDecideParams = approvalDecideParams
        self.approvalDecideResult = approvalDecideResult
        self.approvalPendingParams = approvalPendingParams
        self.approvalPendingResult = approvalPendingResult
        self.catalogAgentsParams = catalogAgentsParams
        self.catalogAgentsResult = catalogAgentsResult
        self.catalogCommandsParams = catalogCommandsParams
        self.catalogCommandsResult = catalogCommandsResult
        self.catalogFilesParams = catalogFilesParams
        self.catalogFilesResult = catalogFilesResult
        self.commandInfo = commandInfo
        self.daemonStatusParams = daemonStatusParams
        self.daemonStatusResult = daemonStatusResult
        self.doctorRunParams = doctorRunParams
        self.doctorRunResult = doctorRunResult
        self.doctorCheck = doctorCheck
        self.harnessEvent = harnessEvent
        self.integration = integration
        self.integrationApproveToolsParams = integrationApproveToolsParams
        self.integrationApproveToolsResult = integrationApproveToolsResult
        self.integrationConnectParams = integrationConnectParams
        self.integrationConnectResult = integrationConnectResult
        self.integrationDisconnectParams = integrationDisconnectParams
        self.integrationDisconnectResult = integrationDisconnectResult
        self.integrationListParams = integrationListParams
        self.integrationListResult = integrationListResult
        self.integrationSkipParams = integrationSkipParams
        self.integrationSkipResult = integrationSkipResult
        self.integrationTestParams = integrationTestParams
        self.integrationTestResult = integrationTestResult
        self.integrationToolsParams = integrationToolsParams
        self.integrationToolsResult = integrationToolsResult
        self.invalidAgent = invalidAgent
        self.mcpToolInfo = mcpToolInfo
        self.modelSetAuthParams = modelSetAuthParams
        self.modelSetAuthResult = modelSetAuthResult
        self.notifyApprovalRequested = notifyApprovalRequested
        self.notifyApprovalResolved = notifyApprovalResolved
        self.notifyBadgeChanged = notifyBadgeChanged
        self.notifyCatalogChanged = notifyCatalogChanged
        self.notifyDoctorResult = notifyDoctorResult
        self.notifyEventAppended = notifyEventAppended
        self.notifyIntegrationStatus = notifyIntegrationStatus
        self.notifyNotify = notifyNotify
        self.notifySessionUpdated = notifySessionUpdated
        self.onboardingCompleteParams = onboardingCompleteParams
        self.onboardingCompleteResult = onboardingCompleteResult
        self.onboardingResetParams = onboardingResetParams
        self.onboardingResetResult = onboardingResetResult
        self.onboardingSetStepParams = onboardingSetStepParams
        self.onboardingSetStepResult = onboardingSetStepResult
        self.onboardingStateParams = onboardingStateParams
        self.onboardingStateResult = onboardingStateResult
        self.onboardingState = onboardingState
        self.oncallGradeParams = oncallGradeParams
        self.oncallGradeResult = oncallGradeResult
        self.oncallMetricsParams = oncallMetricsParams
        self.oncallMetricsResult = oncallMetricsResult
        self.oncallSetEnabledParams = oncallSetEnabledParams
        self.oncallSetEnabledResult = oncallSetEnabledResult
        self.oncallSimulateIncidentParams = oncallSimulateIncidentParams
        self.oncallSimulateIncidentResult = oncallSimulateIncidentResult
        self.policy = policy
        self.policyGetParams = policyGetParams
        self.policyGetResult = policyGetResult
        self.policySetParams = policySetParams
        self.policySetResult = policySetResult
        self.projectAddParams = projectAddParams
        self.projectAddResult = projectAddResult
        self.projectListParams = projectListParams
        self.projectListResult = projectListResult
        self.projectRemoveParams = projectRemoveParams
        self.projectRemoveResult = projectRemoveResult
        self.projectInfo = projectInfo
        self.session = session
        self.sessionCloseParams = sessionCloseParams
        self.sessionCloseResult = sessionCloseResult
        self.sessionCreateParams = sessionCreateParams
        self.sessionCreateResult = sessionCreateResult
        self.sessionDiffParams = sessionDiffParams
        self.sessionDiffResult = sessionDiffResult
        self.sessionGetParams = sessionGetParams
        self.sessionGetResult = sessionGetResult
        self.sessionHistoryParams = sessionHistoryParams
        self.sessionHistoryResult = sessionHistoryResult
        self.sessionInterruptParams = sessionInterruptParams
        self.sessionInterruptResult = sessionInterruptResult
        self.sessionListParams = sessionListParams
        self.sessionListResult = sessionListResult
        self.sessionReopenParams = sessionReopenParams
        self.sessionReopenResult = sessionReopenResult
        self.sessionSendParams = sessionSendParams
        self.sessionSendResult = sessionSendResult
        self.terminalOpenParams = terminalOpenParams
        self.terminalOpenResult = terminalOpenResult
        self.terminalReleaseParams = terminalReleaseParams
        self.terminalReleaseResult = terminalReleaseResult
        self.timelineListParams = timelineListParams
        self.timelineListResult = timelineListResult
        self.triageResult = triageResult
    }
}

// MARK: PurpleProtocol convenience initializers and mutators

public extension PurpleProtocol {
    init(data: Data) throws {
        self = try newJSONDecoder().decode(PurpleProtocol.self, from: data)
    }

    init(_ json: String, using encoding: String.Encoding = .utf8) throws {
        guard let data = json.data(using: encoding) else {
            throw NSError(domain: "JSONDecoding", code: 0, userInfo: nil)
        }
        try self.init(data: data)
    }

    init(fromURL url: URL) throws {
        try self.init(data: try Data(contentsOf: url))
    }

    func with(
        agentInfo: AgentInfo? = nil,
        approval: Approval? = nil,
        approvalDecideParams: ApprovalDecideParams? = nil,
        approvalDecideResult: ApprovalDecideResult? = nil,
        approvalPendingParams: ApprovalPendingParams?? = nil,
        approvalPendingResult: ApprovalPendingResult? = nil,
        catalogAgentsParams: CatalogAgentsParams?? = nil,
        catalogAgentsResult: CatalogAgentsResult? = nil,
        catalogCommandsParams: CatalogCommandsParams?? = nil,
        catalogCommandsResult: CatalogCommandsResult? = nil,
        catalogFilesParams: CatalogFilesParams? = nil,
        catalogFilesResult: CatalogFilesResult? = nil,
        commandInfo: CommandInfo? = nil,
        daemonStatusParams: DaemonStatusParams?? = nil,
        daemonStatusResult: DaemonStatusResult? = nil,
        doctorRunParams: DoctorRunParams?? = nil,
        doctorRunResult: DoctorRunResult? = nil,
        doctorCheck: DoctorCheck? = nil,
        harnessEvent: HarnessEvent? = nil,
        integration: Integration? = nil,
        integrationApproveToolsParams: IntegrationApproveToolsParams? = nil,
        integrationApproveToolsResult: IntegrationApproveToolsResult? = nil,
        integrationConnectParams: IntegrationConnectParams? = nil,
        integrationConnectResult: IntegrationConnectResult? = nil,
        integrationDisconnectParams: IntegrationDisconnectParams? = nil,
        integrationDisconnectResult: IntegrationDisconnectResult? = nil,
        integrationListParams: IntegrationListParams?? = nil,
        integrationListResult: IntegrationListResult? = nil,
        integrationSkipParams: IntegrationSkipParams? = nil,
        integrationSkipResult: IntegrationSkipResult? = nil,
        integrationTestParams: IntegrationTestParams? = nil,
        integrationTestResult: IntegrationTestResult? = nil,
        integrationToolsParams: IntegrationToolsParams? = nil,
        integrationToolsResult: IntegrationToolsResult? = nil,
        invalidAgent: InvalidAgent? = nil,
        mcpToolInfo: MCPToolInfo? = nil,
        modelSetAuthParams: ModelSetAuthParams? = nil,
        modelSetAuthResult: ModelSetAuthResult? = nil,
        notifyApprovalRequested: NotifyApprovalRequested? = nil,
        notifyApprovalResolved: NotifyApprovalResolved? = nil,
        notifyBadgeChanged: NotifyBadgeChanged? = nil,
        notifyCatalogChanged: NotifyCatalogChanged? = nil,
        notifyDoctorResult: NotifyDoctorResult? = nil,
        notifyEventAppended: NotifyEventAppended? = nil,
        notifyIntegrationStatus: NotifyIntegrationStatus? = nil,
        notifyNotify: NotifyNotify? = nil,
        notifySessionUpdated: NotifySessionUpdated? = nil,
        onboardingCompleteParams: OnboardingCompleteParams?? = nil,
        onboardingCompleteResult: OnboardingCompleteResult? = nil,
        onboardingResetParams: OnboardingResetParams?? = nil,
        onboardingResetResult: OnboardingResetResult? = nil,
        onboardingSetStepParams: OnboardingSetStepParams? = nil,
        onboardingSetStepResult: OnboardingSetStepResult? = nil,
        onboardingStateParams: OnboardingStateParams?? = nil,
        onboardingStateResult: OnboardingStateResult? = nil,
        onboardingState: OnboardingState? = nil,
        oncallGradeParams: OncallGradeParams? = nil,
        oncallGradeResult: OncallGradeResult? = nil,
        oncallMetricsParams: OncallMetricsParams?? = nil,
        oncallMetricsResult: OncallMetricsResult? = nil,
        oncallSetEnabledParams: OncallSetEnabledParams? = nil,
        oncallSetEnabledResult: OncallSetEnabledResult? = nil,
        oncallSimulateIncidentParams: OncallSimulateIncidentParams? = nil,
        oncallSimulateIncidentResult: OncallSimulateIncidentResult? = nil,
        policy: Policy? = nil,
        policyGetParams: PolicyGetParams?? = nil,
        policyGetResult: PolicyGetResult? = nil,
        policySetParams: PolicySetParams? = nil,
        policySetResult: PolicySetResult? = nil,
        projectAddParams: ProjectAddParams? = nil,
        projectAddResult: ProjectAddResult? = nil,
        projectListParams: ProjectListParams?? = nil,
        projectListResult: ProjectListResult? = nil,
        projectRemoveParams: ProjectRemoveParams? = nil,
        projectRemoveResult: ProjectRemoveResult? = nil,
        projectInfo: ProjectInfo? = nil,
        session: Session? = nil,
        sessionCloseParams: SessionCloseParams? = nil,
        sessionCloseResult: SessionCloseResult? = nil,
        sessionCreateParams: SessionCreateParams? = nil,
        sessionCreateResult: SessionCreateResult? = nil,
        sessionDiffParams: SessionDiffParams? = nil,
        sessionDiffResult: SessionDiffResult? = nil,
        sessionGetParams: SessionGetParams? = nil,
        sessionGetResult: SessionGetResult? = nil,
        sessionHistoryParams: SessionHistoryParams? = nil,
        sessionHistoryResult: SessionHistoryResult? = nil,
        sessionInterruptParams: SessionInterruptParams? = nil,
        sessionInterruptResult: SessionInterruptResult? = nil,
        sessionListParams: SessionListParams?? = nil,
        sessionListResult: SessionListResult? = nil,
        sessionReopenParams: SessionReopenParams? = nil,
        sessionReopenResult: SessionReopenResult? = nil,
        sessionSendParams: SessionSendParams? = nil,
        sessionSendResult: SessionSendResult? = nil,
        terminalOpenParams: TerminalOpenParams? = nil,
        terminalOpenResult: TerminalOpenResult? = nil,
        terminalReleaseParams: TerminalReleaseParams? = nil,
        terminalReleaseResult: TerminalReleaseResult? = nil,
        timelineListParams: TimelineListParams?? = nil,
        timelineListResult: TimelineListResult? = nil,
        triageResult: TriageResult? = nil
    ) -> PurpleProtocol {
        return PurpleProtocol(
            agentInfo: agentInfo ?? self.agentInfo,
            approval: approval ?? self.approval,
            approvalDecideParams: approvalDecideParams ?? self.approvalDecideParams,
            approvalDecideResult: approvalDecideResult ?? self.approvalDecideResult,
            approvalPendingParams: approvalPendingParams ?? self.approvalPendingParams,
            approvalPendingResult: approvalPendingResult ?? self.approvalPendingResult,
            catalogAgentsParams: catalogAgentsParams ?? self.catalogAgentsParams,
            catalogAgentsResult: catalogAgentsResult ?? self.catalogAgentsResult,
            catalogCommandsParams: catalogCommandsParams ?? self.catalogCommandsParams,
            catalogCommandsResult: catalogCommandsResult ?? self.catalogCommandsResult,
            catalogFilesParams: catalogFilesParams ?? self.catalogFilesParams,
            catalogFilesResult: catalogFilesResult ?? self.catalogFilesResult,
            commandInfo: commandInfo ?? self.commandInfo,
            daemonStatusParams: daemonStatusParams ?? self.daemonStatusParams,
            daemonStatusResult: daemonStatusResult ?? self.daemonStatusResult,
            doctorRunParams: doctorRunParams ?? self.doctorRunParams,
            doctorRunResult: doctorRunResult ?? self.doctorRunResult,
            doctorCheck: doctorCheck ?? self.doctorCheck,
            harnessEvent: harnessEvent ?? self.harnessEvent,
            integration: integration ?? self.integration,
            integrationApproveToolsParams: integrationApproveToolsParams ?? self.integrationApproveToolsParams,
            integrationApproveToolsResult: integrationApproveToolsResult ?? self.integrationApproveToolsResult,
            integrationConnectParams: integrationConnectParams ?? self.integrationConnectParams,
            integrationConnectResult: integrationConnectResult ?? self.integrationConnectResult,
            integrationDisconnectParams: integrationDisconnectParams ?? self.integrationDisconnectParams,
            integrationDisconnectResult: integrationDisconnectResult ?? self.integrationDisconnectResult,
            integrationListParams: integrationListParams ?? self.integrationListParams,
            integrationListResult: integrationListResult ?? self.integrationListResult,
            integrationSkipParams: integrationSkipParams ?? self.integrationSkipParams,
            integrationSkipResult: integrationSkipResult ?? self.integrationSkipResult,
            integrationTestParams: integrationTestParams ?? self.integrationTestParams,
            integrationTestResult: integrationTestResult ?? self.integrationTestResult,
            integrationToolsParams: integrationToolsParams ?? self.integrationToolsParams,
            integrationToolsResult: integrationToolsResult ?? self.integrationToolsResult,
            invalidAgent: invalidAgent ?? self.invalidAgent,
            mcpToolInfo: mcpToolInfo ?? self.mcpToolInfo,
            modelSetAuthParams: modelSetAuthParams ?? self.modelSetAuthParams,
            modelSetAuthResult: modelSetAuthResult ?? self.modelSetAuthResult,
            notifyApprovalRequested: notifyApprovalRequested ?? self.notifyApprovalRequested,
            notifyApprovalResolved: notifyApprovalResolved ?? self.notifyApprovalResolved,
            notifyBadgeChanged: notifyBadgeChanged ?? self.notifyBadgeChanged,
            notifyCatalogChanged: notifyCatalogChanged ?? self.notifyCatalogChanged,
            notifyDoctorResult: notifyDoctorResult ?? self.notifyDoctorResult,
            notifyEventAppended: notifyEventAppended ?? self.notifyEventAppended,
            notifyIntegrationStatus: notifyIntegrationStatus ?? self.notifyIntegrationStatus,
            notifyNotify: notifyNotify ?? self.notifyNotify,
            notifySessionUpdated: notifySessionUpdated ?? self.notifySessionUpdated,
            onboardingCompleteParams: onboardingCompleteParams ?? self.onboardingCompleteParams,
            onboardingCompleteResult: onboardingCompleteResult ?? self.onboardingCompleteResult,
            onboardingResetParams: onboardingResetParams ?? self.onboardingResetParams,
            onboardingResetResult: onboardingResetResult ?? self.onboardingResetResult,
            onboardingSetStepParams: onboardingSetStepParams ?? self.onboardingSetStepParams,
            onboardingSetStepResult: onboardingSetStepResult ?? self.onboardingSetStepResult,
            onboardingStateParams: onboardingStateParams ?? self.onboardingStateParams,
            onboardingStateResult: onboardingStateResult ?? self.onboardingStateResult,
            onboardingState: onboardingState ?? self.onboardingState,
            oncallGradeParams: oncallGradeParams ?? self.oncallGradeParams,
            oncallGradeResult: oncallGradeResult ?? self.oncallGradeResult,
            oncallMetricsParams: oncallMetricsParams ?? self.oncallMetricsParams,
            oncallMetricsResult: oncallMetricsResult ?? self.oncallMetricsResult,
            oncallSetEnabledParams: oncallSetEnabledParams ?? self.oncallSetEnabledParams,
            oncallSetEnabledResult: oncallSetEnabledResult ?? self.oncallSetEnabledResult,
            oncallSimulateIncidentParams: oncallSimulateIncidentParams ?? self.oncallSimulateIncidentParams,
            oncallSimulateIncidentResult: oncallSimulateIncidentResult ?? self.oncallSimulateIncidentResult,
            policy: policy ?? self.policy,
            policyGetParams: policyGetParams ?? self.policyGetParams,
            policyGetResult: policyGetResult ?? self.policyGetResult,
            policySetParams: policySetParams ?? self.policySetParams,
            policySetResult: policySetResult ?? self.policySetResult,
            projectAddParams: projectAddParams ?? self.projectAddParams,
            projectAddResult: projectAddResult ?? self.projectAddResult,
            projectListParams: projectListParams ?? self.projectListParams,
            projectListResult: projectListResult ?? self.projectListResult,
            projectRemoveParams: projectRemoveParams ?? self.projectRemoveParams,
            projectRemoveResult: projectRemoveResult ?? self.projectRemoveResult,
            projectInfo: projectInfo ?? self.projectInfo,
            session: session ?? self.session,
            sessionCloseParams: sessionCloseParams ?? self.sessionCloseParams,
            sessionCloseResult: sessionCloseResult ?? self.sessionCloseResult,
            sessionCreateParams: sessionCreateParams ?? self.sessionCreateParams,
            sessionCreateResult: sessionCreateResult ?? self.sessionCreateResult,
            sessionDiffParams: sessionDiffParams ?? self.sessionDiffParams,
            sessionDiffResult: sessionDiffResult ?? self.sessionDiffResult,
            sessionGetParams: sessionGetParams ?? self.sessionGetParams,
            sessionGetResult: sessionGetResult ?? self.sessionGetResult,
            sessionHistoryParams: sessionHistoryParams ?? self.sessionHistoryParams,
            sessionHistoryResult: sessionHistoryResult ?? self.sessionHistoryResult,
            sessionInterruptParams: sessionInterruptParams ?? self.sessionInterruptParams,
            sessionInterruptResult: sessionInterruptResult ?? self.sessionInterruptResult,
            sessionListParams: sessionListParams ?? self.sessionListParams,
            sessionListResult: sessionListResult ?? self.sessionListResult,
            sessionReopenParams: sessionReopenParams ?? self.sessionReopenParams,
            sessionReopenResult: sessionReopenResult ?? self.sessionReopenResult,
            sessionSendParams: sessionSendParams ?? self.sessionSendParams,
            sessionSendResult: sessionSendResult ?? self.sessionSendResult,
            terminalOpenParams: terminalOpenParams ?? self.terminalOpenParams,
            terminalOpenResult: terminalOpenResult ?? self.terminalOpenResult,
            terminalReleaseParams: terminalReleaseParams ?? self.terminalReleaseParams,
            terminalReleaseResult: terminalReleaseResult ?? self.terminalReleaseResult,
            timelineListParams: timelineListParams ?? self.timelineListParams,
            timelineListResult: timelineListResult ?? self.timelineListResult,
            triageResult: triageResult ?? self.triageResult
        )
    }

    func jsonData() throws -> Data {
        return try newJSONEncoder().encode(self)
    }

    func jsonString(encoding: String.Encoding = .utf8) throws -> String? {
        return String(data: try self.jsonData(), encoding: encoding)
    }
}

// MARK: - AgentInfo
public struct AgentInfo: Codable {
    public let color: String?
    public let customPrompt: Bool
    public let description: String
    public let model: String?
    public let name: String
    public let path: String?
    public let source: AgentInfoSource

    public init(color: String?, customPrompt: Bool, description: String, model: String?, name: String, path: String?, source: AgentInfoSource) {
        self.color = color
        self.customPrompt = customPrompt
        self.description = description
        self.model = model
        self.name = name
        self.path = path
        self.source = source
    }
}

// MARK: AgentInfo convenience initializers and mutators

public extension AgentInfo {
    init(data: Data) throws {
        self = try newJSONDecoder().decode(AgentInfo.self, from: data)
    }

    init(_ json: String, using encoding: String.Encoding = .utf8) throws {
        guard let data = json.data(using: encoding) else {
            throw NSError(domain: "JSONDecoding", code: 0, userInfo: nil)
        }
        try self.init(data: data)
    }

    init(fromURL url: URL) throws {
        try self.init(data: try Data(contentsOf: url))
    }

    func with(
        color: String?? = nil,
        customPrompt: Bool? = nil,
        description: String? = nil,
        model: String?? = nil,
        name: String? = nil,
        path: String?? = nil,
        source: AgentInfoSource? = nil
    ) -> AgentInfo {
        return AgentInfo(
            color: color ?? self.color,
            customPrompt: customPrompt ?? self.customPrompt,
            description: description ?? self.description,
            model: model ?? self.model,
            name: name ?? self.name,
            path: path ?? self.path,
            source: source ?? self.source
        )
    }

    func jsonData() throws -> Data {
        return try newJSONEncoder().encode(self)
    }

    func jsonString(encoding: String.Encoding = .utf8) throws -> String? {
        return String(data: try self.jsonData(), encoding: encoding)
    }
}

public enum AgentInfoSource: String, Codable {
    case builtin = "builtin"
    case project = "project"
    case user = "user"
}

// MARK: - Approval
public struct Approval: Codable {
    public let createdAt: Int
    public let decidedAt: Int?
    public let decidedBy: DecidedBy?
    public let decision: ApprovalDecision?
    public let id: Int
    public let input: JSONAny?
    public let rule: String?
    public let sessionID, tool: String

    public enum CodingKeys: String, CodingKey {
        case createdAt, decidedAt, decidedBy, decision, id, input, rule
        case sessionID = "sessionId"
        case tool
    }

    public init(createdAt: Int, decidedAt: Int?, decidedBy: DecidedBy?, decision: ApprovalDecision?, id: Int, input: JSONAny?, rule: String?, sessionID: String, tool: String) {
        self.createdAt = createdAt
        self.decidedAt = decidedAt
        self.decidedBy = decidedBy
        self.decision = decision
        self.id = id
        self.input = input
        self.rule = rule
        self.sessionID = sessionID
        self.tool = tool
    }
}

// MARK: Approval convenience initializers and mutators

public extension Approval {
    init(data: Data) throws {
        self = try newJSONDecoder().decode(Approval.self, from: data)
    }

    init(_ json: String, using encoding: String.Encoding = .utf8) throws {
        guard let data = json.data(using: encoding) else {
            throw NSError(domain: "JSONDecoding", code: 0, userInfo: nil)
        }
        try self.init(data: data)
    }

    init(fromURL url: URL) throws {
        try self.init(data: try Data(contentsOf: url))
    }

    func with(
        createdAt: Int? = nil,
        decidedAt: Int?? = nil,
        decidedBy: DecidedBy?? = nil,
        decision: ApprovalDecision?? = nil,
        id: Int? = nil,
        input: JSONAny?? = nil,
        rule: String?? = nil,
        sessionID: String? = nil,
        tool: String? = nil
    ) -> Approval {
        return Approval(
            createdAt: createdAt ?? self.createdAt,
            decidedAt: decidedAt ?? self.decidedAt,
            decidedBy: decidedBy ?? self.decidedBy,
            decision: decision ?? self.decision,
            id: id ?? self.id,
            input: input ?? self.input,
            rule: rule ?? self.rule,
            sessionID: sessionID ?? self.sessionID,
            tool: tool ?? self.tool
        )
    }

    func jsonData() throws -> Data {
        return try newJSONEncoder().encode(self)
    }

    func jsonString(encoding: String.Encoding = .utf8) throws -> String? {
        return String(data: try self.jsonData(), encoding: encoding)
    }
}

public enum DecidedBy: String, Codable {
    case policy = "policy"
    case timeout = "timeout"
    case user = "user"
}

public enum ApprovalDecision: String, Codable {
    case allow = "allow"
    case deny = "deny"
}

// MARK: - ApprovalDecideParams
public struct ApprovalDecideParams: Codable {
    public let approvalID: Int
    public let decision: ApprovalDecideParamsDecision
    public let remember: Bool?

    public enum CodingKeys: String, CodingKey {
        case approvalID = "approvalId"
        case decision, remember
    }

    public init(approvalID: Int, decision: ApprovalDecideParamsDecision, remember: Bool?) {
        self.approvalID = approvalID
        self.decision = decision
        self.remember = remember
    }
}

// MARK: ApprovalDecideParams convenience initializers and mutators

public extension ApprovalDecideParams {
    init(data: Data) throws {
        self = try newJSONDecoder().decode(ApprovalDecideParams.self, from: data)
    }

    init(_ json: String, using encoding: String.Encoding = .utf8) throws {
        guard let data = json.data(using: encoding) else {
            throw NSError(domain: "JSONDecoding", code: 0, userInfo: nil)
        }
        try self.init(data: data)
    }

    init(fromURL url: URL) throws {
        try self.init(data: try Data(contentsOf: url))
    }

    func with(
        approvalID: Int? = nil,
        decision: ApprovalDecideParamsDecision? = nil,
        remember: Bool?? = nil
    ) -> ApprovalDecideParams {
        return ApprovalDecideParams(
            approvalID: approvalID ?? self.approvalID,
            decision: decision ?? self.decision,
            remember: remember ?? self.remember
        )
    }

    func jsonData() throws -> Data {
        return try newJSONEncoder().encode(self)
    }

    func jsonString(encoding: String.Encoding = .utf8) throws -> String? {
        return String(data: try self.jsonData(), encoding: encoding)
    }
}

public enum ApprovalDecideParamsDecision: String, Codable {
    case allow = "allow"
    case allowSession = "allow-session"
    case deny = "deny"
}

// MARK: - ApprovalDecideResult
public struct ApprovalDecideResult: Codable {
    public let ok: Bool

    public init(ok: Bool) {
        self.ok = ok
    }
}

// MARK: ApprovalDecideResult convenience initializers and mutators

public extension ApprovalDecideResult {
    init(data: Data) throws {
        self = try newJSONDecoder().decode(ApprovalDecideResult.self, from: data)
    }

    init(_ json: String, using encoding: String.Encoding = .utf8) throws {
        guard let data = json.data(using: encoding) else {
            throw NSError(domain: "JSONDecoding", code: 0, userInfo: nil)
        }
        try self.init(data: data)
    }

    init(fromURL url: URL) throws {
        try self.init(data: try Data(contentsOf: url))
    }

    func with(
        ok: Bool? = nil
    ) -> ApprovalDecideResult {
        return ApprovalDecideResult(
            ok: ok ?? self.ok
        )
    }

    func jsonData() throws -> Data {
        return try newJSONEncoder().encode(self)
    }

    func jsonString(encoding: String.Encoding = .utf8) throws -> String? {
        return String(data: try self.jsonData(), encoding: encoding)
    }
}

// MARK: - ApprovalPendingParams
public struct ApprovalPendingParams: Codable {

    public init() {
    }
}

// MARK: ApprovalPendingParams convenience initializers and mutators

public extension ApprovalPendingParams {
    init(data: Data) throws {
        self = try newJSONDecoder().decode(ApprovalPendingParams.self, from: data)
    }

    init(_ json: String, using encoding: String.Encoding = .utf8) throws {
        guard let data = json.data(using: encoding) else {
            throw NSError(domain: "JSONDecoding", code: 0, userInfo: nil)
        }
        try self.init(data: data)
    }

    init(fromURL url: URL) throws {
        try self.init(data: try Data(contentsOf: url))
    }

    func with(
    ) -> ApprovalPendingParams {
        return ApprovalPendingParams(
        )
    }

    func jsonData() throws -> Data {
        return try newJSONEncoder().encode(self)
    }

    func jsonString(encoding: String.Encoding = .utf8) throws -> String? {
        return String(data: try self.jsonData(), encoding: encoding)
    }
}

// MARK: - ApprovalPendingResult
public struct ApprovalPendingResult: Codable {
    public let approvals: [Approval]

    public init(approvals: [Approval]) {
        self.approvals = approvals
    }
}

// MARK: ApprovalPendingResult convenience initializers and mutators

public extension ApprovalPendingResult {
    init(data: Data) throws {
        self = try newJSONDecoder().decode(ApprovalPendingResult.self, from: data)
    }

    init(_ json: String, using encoding: String.Encoding = .utf8) throws {
        guard let data = json.data(using: encoding) else {
            throw NSError(domain: "JSONDecoding", code: 0, userInfo: nil)
        }
        try self.init(data: data)
    }

    init(fromURL url: URL) throws {
        try self.init(data: try Data(contentsOf: url))
    }

    func with(
        approvals: [Approval]? = nil
    ) -> ApprovalPendingResult {
        return ApprovalPendingResult(
            approvals: approvals ?? self.approvals
        )
    }

    func jsonData() throws -> Data {
        return try newJSONEncoder().encode(self)
    }

    func jsonString(encoding: String.Encoding = .utf8) throws -> String? {
        return String(data: try self.jsonData(), encoding: encoding)
    }
}

// MARK: - CatalogAgentsParams
public struct CatalogAgentsParams: Codable {
    public let project: String?

    public init(project: String?) {
        self.project = project
    }
}

// MARK: CatalogAgentsParams convenience initializers and mutators

public extension CatalogAgentsParams {
    init(data: Data) throws {
        self = try newJSONDecoder().decode(CatalogAgentsParams.self, from: data)
    }

    init(_ json: String, using encoding: String.Encoding = .utf8) throws {
        guard let data = json.data(using: encoding) else {
            throw NSError(domain: "JSONDecoding", code: 0, userInfo: nil)
        }
        try self.init(data: data)
    }

    init(fromURL url: URL) throws {
        try self.init(data: try Data(contentsOf: url))
    }

    func with(
        project: String?? = nil
    ) -> CatalogAgentsParams {
        return CatalogAgentsParams(
            project: project ?? self.project
        )
    }

    func jsonData() throws -> Data {
        return try newJSONEncoder().encode(self)
    }

    func jsonString(encoding: String.Encoding = .utf8) throws -> String? {
        return String(data: try self.jsonData(), encoding: encoding)
    }
}

// MARK: - CatalogAgentsResult
public struct CatalogAgentsResult: Codable {
    public let agents: [AgentInfo]
    public let invalid: [InvalidAgent]

    public init(agents: [AgentInfo], invalid: [InvalidAgent]) {
        self.agents = agents
        self.invalid = invalid
    }
}

// MARK: CatalogAgentsResult convenience initializers and mutators

public extension CatalogAgentsResult {
    init(data: Data) throws {
        self = try newJSONDecoder().decode(CatalogAgentsResult.self, from: data)
    }

    init(_ json: String, using encoding: String.Encoding = .utf8) throws {
        guard let data = json.data(using: encoding) else {
            throw NSError(domain: "JSONDecoding", code: 0, userInfo: nil)
        }
        try self.init(data: data)
    }

    init(fromURL url: URL) throws {
        try self.init(data: try Data(contentsOf: url))
    }

    func with(
        agents: [AgentInfo]? = nil,
        invalid: [InvalidAgent]? = nil
    ) -> CatalogAgentsResult {
        return CatalogAgentsResult(
            agents: agents ?? self.agents,
            invalid: invalid ?? self.invalid
        )
    }

    func jsonData() throws -> Data {
        return try newJSONEncoder().encode(self)
    }

    func jsonString(encoding: String.Encoding = .utf8) throws -> String? {
        return String(data: try self.jsonData(), encoding: encoding)
    }
}

// MARK: - InvalidAgent
public struct InvalidAgent: Codable {
    public let path, reason: String

    public init(path: String, reason: String) {
        self.path = path
        self.reason = reason
    }
}

// MARK: InvalidAgent convenience initializers and mutators

public extension InvalidAgent {
    init(data: Data) throws {
        self = try newJSONDecoder().decode(InvalidAgent.self, from: data)
    }

    init(_ json: String, using encoding: String.Encoding = .utf8) throws {
        guard let data = json.data(using: encoding) else {
            throw NSError(domain: "JSONDecoding", code: 0, userInfo: nil)
        }
        try self.init(data: data)
    }

    init(fromURL url: URL) throws {
        try self.init(data: try Data(contentsOf: url))
    }

    func with(
        path: String? = nil,
        reason: String? = nil
    ) -> InvalidAgent {
        return InvalidAgent(
            path: path ?? self.path,
            reason: reason ?? self.reason
        )
    }

    func jsonData() throws -> Data {
        return try newJSONEncoder().encode(self)
    }

    func jsonString(encoding: String.Encoding = .utf8) throws -> String? {
        return String(data: try self.jsonData(), encoding: encoding)
    }
}

// MARK: - CatalogCommandsParams
public struct CatalogCommandsParams: Codable {
    public let project, sessionID: String?

    public enum CodingKeys: String, CodingKey {
        case project
        case sessionID = "sessionId"
    }

    public init(project: String?, sessionID: String?) {
        self.project = project
        self.sessionID = sessionID
    }
}

// MARK: CatalogCommandsParams convenience initializers and mutators

public extension CatalogCommandsParams {
    init(data: Data) throws {
        self = try newJSONDecoder().decode(CatalogCommandsParams.self, from: data)
    }

    init(_ json: String, using encoding: String.Encoding = .utf8) throws {
        guard let data = json.data(using: encoding) else {
            throw NSError(domain: "JSONDecoding", code: 0, userInfo: nil)
        }
        try self.init(data: data)
    }

    init(fromURL url: URL) throws {
        try self.init(data: try Data(contentsOf: url))
    }

    func with(
        project: String?? = nil,
        sessionID: String?? = nil
    ) -> CatalogCommandsParams {
        return CatalogCommandsParams(
            project: project ?? self.project,
            sessionID: sessionID ?? self.sessionID
        )
    }

    func jsonData() throws -> Data {
        return try newJSONEncoder().encode(self)
    }

    func jsonString(encoding: String.Encoding = .utf8) throws -> String? {
        return String(data: try self.jsonData(), encoding: encoding)
    }
}

// MARK: - CatalogCommandsResult
public struct CatalogCommandsResult: Codable {
    public let commands: [CommandInfo]

    public init(commands: [CommandInfo]) {
        self.commands = commands
    }
}

// MARK: CatalogCommandsResult convenience initializers and mutators

public extension CatalogCommandsResult {
    init(data: Data) throws {
        self = try newJSONDecoder().decode(CatalogCommandsResult.self, from: data)
    }

    init(_ json: String, using encoding: String.Encoding = .utf8) throws {
        guard let data = json.data(using: encoding) else {
            throw NSError(domain: "JSONDecoding", code: 0, userInfo: nil)
        }
        try self.init(data: data)
    }

    init(fromURL url: URL) throws {
        try self.init(data: try Data(contentsOf: url))
    }

    func with(
        commands: [CommandInfo]? = nil
    ) -> CatalogCommandsResult {
        return CatalogCommandsResult(
            commands: commands ?? self.commands
        )
    }

    func jsonData() throws -> Data {
        return try newJSONEncoder().encode(self)
    }

    func jsonString(encoding: String.Encoding = .utf8) throws -> String? {
        return String(data: try self.jsonData(), encoding: encoding)
    }
}

// MARK: - CommandInfo
public struct CommandInfo: Codable {
    public let argumentHint: String?
    public let description, name: String
    public let source: CommandInfoSource

    public init(argumentHint: String?, description: String, name: String, source: CommandInfoSource) {
        self.argumentHint = argumentHint
        self.description = description
        self.name = name
        self.source = source
    }
}

// MARK: CommandInfo convenience initializers and mutators

public extension CommandInfo {
    init(data: Data) throws {
        self = try newJSONDecoder().decode(CommandInfo.self, from: data)
    }

    init(_ json: String, using encoding: String.Encoding = .utf8) throws {
        guard let data = json.data(using: encoding) else {
            throw NSError(domain: "JSONDecoding", code: 0, userInfo: nil)
        }
        try self.init(data: data)
    }

    init(fromURL url: URL) throws {
        try self.init(data: try Data(contentsOf: url))
    }

    func with(
        argumentHint: String?? = nil,
        description: String? = nil,
        name: String? = nil,
        source: CommandInfoSource? = nil
    ) -> CommandInfo {
        return CommandInfo(
            argumentHint: argumentHint ?? self.argumentHint,
            description: description ?? self.description,
            name: name ?? self.name,
            source: source ?? self.source
        )
    }

    func jsonData() throws -> Data {
        return try newJSONEncoder().encode(self)
    }

    func jsonString(encoding: String.Encoding = .utf8) throws -> String? {
        return String(data: try self.jsonData(), encoding: encoding)
    }
}

public enum CommandInfoSource: String, Codable {
    case projectCommand = "project-command"
    case projectSkill = "project-skill"
    case sdk = "sdk"
    case userCommand = "user-command"
    case userSkill = "user-skill"
}

// MARK: - CatalogFilesParams
public struct CatalogFilesParams: Codable {
    public let query: String?
    public let sessionID: String

    public enum CodingKeys: String, CodingKey {
        case query
        case sessionID = "sessionId"
    }

    public init(query: String?, sessionID: String) {
        self.query = query
        self.sessionID = sessionID
    }
}

// MARK: CatalogFilesParams convenience initializers and mutators

public extension CatalogFilesParams {
    init(data: Data) throws {
        self = try newJSONDecoder().decode(CatalogFilesParams.self, from: data)
    }

    init(_ json: String, using encoding: String.Encoding = .utf8) throws {
        guard let data = json.data(using: encoding) else {
            throw NSError(domain: "JSONDecoding", code: 0, userInfo: nil)
        }
        try self.init(data: data)
    }

    init(fromURL url: URL) throws {
        try self.init(data: try Data(contentsOf: url))
    }

    func with(
        query: String?? = nil,
        sessionID: String? = nil
    ) -> CatalogFilesParams {
        return CatalogFilesParams(
            query: query ?? self.query,
            sessionID: sessionID ?? self.sessionID
        )
    }

    func jsonData() throws -> Data {
        return try newJSONEncoder().encode(self)
    }

    func jsonString(encoding: String.Encoding = .utf8) throws -> String? {
        return String(data: try self.jsonData(), encoding: encoding)
    }
}

// MARK: - CatalogFilesResult
public struct CatalogFilesResult: Codable {
    public let files: [String]

    public init(files: [String]) {
        self.files = files
    }
}

// MARK: CatalogFilesResult convenience initializers and mutators

public extension CatalogFilesResult {
    init(data: Data) throws {
        self = try newJSONDecoder().decode(CatalogFilesResult.self, from: data)
    }

    init(_ json: String, using encoding: String.Encoding = .utf8) throws {
        guard let data = json.data(using: encoding) else {
            throw NSError(domain: "JSONDecoding", code: 0, userInfo: nil)
        }
        try self.init(data: data)
    }

    init(fromURL url: URL) throws {
        try self.init(data: try Data(contentsOf: url))
    }

    func with(
        files: [String]? = nil
    ) -> CatalogFilesResult {
        return CatalogFilesResult(
            files: files ?? self.files
        )
    }

    func jsonData() throws -> Data {
        return try newJSONEncoder().encode(self)
    }

    func jsonString(encoding: String.Encoding = .utf8) throws -> String? {
        return String(data: try self.jsonData(), encoding: encoding)
    }
}

// MARK: - DaemonStatusParams
public struct DaemonStatusParams: Codable {

    public init() {
    }
}

// MARK: DaemonStatusParams convenience initializers and mutators

public extension DaemonStatusParams {
    init(data: Data) throws {
        self = try newJSONDecoder().decode(DaemonStatusParams.self, from: data)
    }

    init(_ json: String, using encoding: String.Encoding = .utf8) throws {
        guard let data = json.data(using: encoding) else {
            throw NSError(domain: "JSONDecoding", code: 0, userInfo: nil)
        }
        try self.init(data: data)
    }

    init(fromURL url: URL) throws {
        try self.init(data: try Data(contentsOf: url))
    }

    func with(
    ) -> DaemonStatusParams {
        return DaemonStatusParams(
        )
    }

    func jsonData() throws -> Data {
        return try newJSONEncoder().encode(self)
    }

    func jsonString(encoding: String.Encoding = .utf8) throws -> String? {
        return String(data: try self.jsonData(), encoding: encoding)
    }
}

// MARK: - DaemonStatusResult
public struct DaemonStatusResult: Codable {
    public let demoMode: Bool
    public let needsActionCount: Int
    public let oncallEnabled: Bool
    public let policyError: String?
    public let policyValid: Bool
    public let protocolVersion, sessionCount, startedAt: Int
    public let version: String

    public init(demoMode: Bool, needsActionCount: Int, oncallEnabled: Bool, policyError: String?, policyValid: Bool, protocolVersion: Int, sessionCount: Int, startedAt: Int, version: String) {
        self.demoMode = demoMode
        self.needsActionCount = needsActionCount
        self.oncallEnabled = oncallEnabled
        self.policyError = policyError
        self.policyValid = policyValid
        self.protocolVersion = protocolVersion
        self.sessionCount = sessionCount
        self.startedAt = startedAt
        self.version = version
    }
}

// MARK: DaemonStatusResult convenience initializers and mutators

public extension DaemonStatusResult {
    init(data: Data) throws {
        self = try newJSONDecoder().decode(DaemonStatusResult.self, from: data)
    }

    init(_ json: String, using encoding: String.Encoding = .utf8) throws {
        guard let data = json.data(using: encoding) else {
            throw NSError(domain: "JSONDecoding", code: 0, userInfo: nil)
        }
        try self.init(data: data)
    }

    init(fromURL url: URL) throws {
        try self.init(data: try Data(contentsOf: url))
    }

    func with(
        demoMode: Bool? = nil,
        needsActionCount: Int? = nil,
        oncallEnabled: Bool? = nil,
        policyError: String?? = nil,
        policyValid: Bool? = nil,
        protocolVersion: Int? = nil,
        sessionCount: Int? = nil,
        startedAt: Int? = nil,
        version: String? = nil
    ) -> DaemonStatusResult {
        return DaemonStatusResult(
            demoMode: demoMode ?? self.demoMode,
            needsActionCount: needsActionCount ?? self.needsActionCount,
            oncallEnabled: oncallEnabled ?? self.oncallEnabled,
            policyError: policyError ?? self.policyError,
            policyValid: policyValid ?? self.policyValid,
            protocolVersion: protocolVersion ?? self.protocolVersion,
            sessionCount: sessionCount ?? self.sessionCount,
            startedAt: startedAt ?? self.startedAt,
            version: version ?? self.version
        )
    }

    func jsonData() throws -> Data {
        return try newJSONEncoder().encode(self)
    }

    func jsonString(encoding: String.Encoding = .utf8) throws -> String? {
        return String(data: try self.jsonData(), encoding: encoding)
    }
}

// MARK: - DoctorCheck
public struct DoctorCheck: Codable {
    public let blocking: Bool
    public let detail: String
    public let fix: String?
    public let id, label: String
    public let status: DoctorCheckStatus

    public init(blocking: Bool, detail: String, fix: String?, id: String, label: String, status: DoctorCheckStatus) {
        self.blocking = blocking
        self.detail = detail
        self.fix = fix
        self.id = id
        self.label = label
        self.status = status
    }
}

// MARK: DoctorCheck convenience initializers and mutators

public extension DoctorCheck {
    init(data: Data) throws {
        self = try newJSONDecoder().decode(DoctorCheck.self, from: data)
    }

    init(_ json: String, using encoding: String.Encoding = .utf8) throws {
        guard let data = json.data(using: encoding) else {
            throw NSError(domain: "JSONDecoding", code: 0, userInfo: nil)
        }
        try self.init(data: data)
    }

    init(fromURL url: URL) throws {
        try self.init(data: try Data(contentsOf: url))
    }

    func with(
        blocking: Bool? = nil,
        detail: String? = nil,
        fix: String?? = nil,
        id: String? = nil,
        label: String? = nil,
        status: DoctorCheckStatus? = nil
    ) -> DoctorCheck {
        return DoctorCheck(
            blocking: blocking ?? self.blocking,
            detail: detail ?? self.detail,
            fix: fix ?? self.fix,
            id: id ?? self.id,
            label: label ?? self.label,
            status: status ?? self.status
        )
    }

    func jsonData() throws -> Data {
        return try newJSONEncoder().encode(self)
    }

    func jsonString(encoding: String.Encoding = .utf8) throws -> String? {
        return String(data: try self.jsonData(), encoding: encoding)
    }
}

public enum DoctorCheckStatus: String, Codable {
    case fail = "fail"
    case pass = "pass"
    case warn = "warn"
}

// MARK: - DoctorRunParams
public struct DoctorRunParams: Codable {

    public init() {
    }
}

// MARK: DoctorRunParams convenience initializers and mutators

public extension DoctorRunParams {
    init(data: Data) throws {
        self = try newJSONDecoder().decode(DoctorRunParams.self, from: data)
    }

    init(_ json: String, using encoding: String.Encoding = .utf8) throws {
        guard let data = json.data(using: encoding) else {
            throw NSError(domain: "JSONDecoding", code: 0, userInfo: nil)
        }
        try self.init(data: data)
    }

    init(fromURL url: URL) throws {
        try self.init(data: try Data(contentsOf: url))
    }

    func with(
    ) -> DoctorRunParams {
        return DoctorRunParams(
        )
    }

    func jsonData() throws -> Data {
        return try newJSONEncoder().encode(self)
    }

    func jsonString(encoding: String.Encoding = .utf8) throws -> String? {
        return String(data: try self.jsonData(), encoding: encoding)
    }
}

// MARK: - DoctorRunResult
public struct DoctorRunResult: Codable {
    public let checks: [DoctorCheck]
    public let ok: Bool

    public init(checks: [DoctorCheck], ok: Bool) {
        self.checks = checks
        self.ok = ok
    }
}

// MARK: DoctorRunResult convenience initializers and mutators

public extension DoctorRunResult {
    init(data: Data) throws {
        self = try newJSONDecoder().decode(DoctorRunResult.self, from: data)
    }

    init(_ json: String, using encoding: String.Encoding = .utf8) throws {
        guard let data = json.data(using: encoding) else {
            throw NSError(domain: "JSONDecoding", code: 0, userInfo: nil)
        }
        try self.init(data: data)
    }

    init(fromURL url: URL) throws {
        try self.init(data: try Data(contentsOf: url))
    }

    func with(
        checks: [DoctorCheck]? = nil,
        ok: Bool? = nil
    ) -> DoctorRunResult {
        return DoctorRunResult(
            checks: checks ?? self.checks,
            ok: ok ?? self.ok
        )
    }

    func jsonData() throws -> Data {
        return try newJSONEncoder().encode(self)
    }

    func jsonString(encoding: String.Encoding = .utf8) throws -> String? {
        return String(data: try self.jsonData(), encoding: encoding)
    }
}

// MARK: - HarnessEvent
public struct HarnessEvent: Codable {
    public let demo: Bool?
    public let id, occurredAt: Int
    public let payload: JSONAny?
    public let sessionID: String?
    public let severity: Severity?
    public let source: SourceElement
    public let type: String
    public let url: String?

    public enum CodingKeys: String, CodingKey {
        case demo, id, occurredAt, payload
        case sessionID = "sessionId"
        case severity, source, type, url
    }

    public init(demo: Bool?, id: Int, occurredAt: Int, payload: JSONAny?, sessionID: String?, severity: Severity?, source: SourceElement, type: String, url: String?) {
        self.demo = demo
        self.id = id
        self.occurredAt = occurredAt
        self.payload = payload
        self.sessionID = sessionID
        self.severity = severity
        self.source = source
        self.type = type
        self.url = url
    }
}

// MARK: HarnessEvent convenience initializers and mutators

public extension HarnessEvent {
    init(data: Data) throws {
        self = try newJSONDecoder().decode(HarnessEvent.self, from: data)
    }

    init(_ json: String, using encoding: String.Encoding = .utf8) throws {
        guard let data = json.data(using: encoding) else {
            throw NSError(domain: "JSONDecoding", code: 0, userInfo: nil)
        }
        try self.init(data: data)
    }

    init(fromURL url: URL) throws {
        try self.init(data: try Data(contentsOf: url))
    }

    func with(
        demo: Bool?? = nil,
        id: Int? = nil,
        occurredAt: Int? = nil,
        payload: JSONAny?? = nil,
        sessionID: String?? = nil,
        severity: Severity?? = nil,
        source: SourceElement? = nil,
        type: String? = nil,
        url: String?? = nil
    ) -> HarnessEvent {
        return HarnessEvent(
            demo: demo ?? self.demo,
            id: id ?? self.id,
            occurredAt: occurredAt ?? self.occurredAt,
            payload: payload ?? self.payload,
            sessionID: sessionID ?? self.sessionID,
            severity: severity ?? self.severity,
            source: source ?? self.source,
            type: type ?? self.type,
            url: url ?? self.url
        )
    }

    func jsonData() throws -> Data {
        return try newJSONEncoder().encode(self)
    }

    func jsonString(encoding: String.Encoding = .utf8) throws -> String? {
        return String(data: try self.jsonData(), encoding: encoding)
    }
}

public enum Severity: String, Codable {
    case critical = "critical"
    case info = "info"
    case warning = "warning"
}

public enum SourceElement: String, Codable {
    case betterstack = "betterstack"
    case harness = "harness"
    case meticulous = "meticulous"
    case sdk = "sdk"
    case sentry = "sentry"
}

// MARK: - Integration
public struct Integration: Codable {
    public let account: String?
    public let error: String?
    public let id: ID
    public let label: String
    public let limitations: [String]?
    public let methods: [Method]
    public let org: String?
    public let readonly: Bool
    public let role: String?
    public let status: IntegrationStatus
    public let testedAt: Int?

    public init(account: String?, error: String?, id: ID, label: String, limitations: [String]?, methods: [Method], org: String?, readonly: Bool, role: String?, status: IntegrationStatus, testedAt: Int?) {
        self.account = account
        self.error = error
        self.id = id
        self.label = label
        self.limitations = limitations
        self.methods = methods
        self.org = org
        self.readonly = readonly
        self.role = role
        self.status = status
        self.testedAt = testedAt
    }
}

// MARK: Integration convenience initializers and mutators

public extension Integration {
    init(data: Data) throws {
        self = try newJSONDecoder().decode(Integration.self, from: data)
    }

    init(_ json: String, using encoding: String.Encoding = .utf8) throws {
        guard let data = json.data(using: encoding) else {
            throw NSError(domain: "JSONDecoding", code: 0, userInfo: nil)
        }
        try self.init(data: data)
    }

    init(fromURL url: URL) throws {
        try self.init(data: try Data(contentsOf: url))
    }

    func with(
        account: String?? = nil,
        error: String?? = nil,
        id: ID? = nil,
        label: String? = nil,
        limitations: [String]?? = nil,
        methods: [Method]? = nil,
        org: String?? = nil,
        readonly: Bool? = nil,
        role: String?? = nil,
        status: IntegrationStatus? = nil,
        testedAt: Int?? = nil
    ) -> Integration {
        return Integration(
            account: account ?? self.account,
            error: error ?? self.error,
            id: id ?? self.id,
            label: label ?? self.label,
            limitations: limitations ?? self.limitations,
            methods: methods ?? self.methods,
            org: org ?? self.org,
            readonly: readonly ?? self.readonly,
            role: role ?? self.role,
            status: status ?? self.status,
            testedAt: testedAt ?? self.testedAt
        )
    }

    func jsonData() throws -> Data {
        return try newJSONEncoder().encode(self)
    }

    func jsonString(encoding: String.Encoding = .utf8) throws -> String? {
        return String(data: try self.jsonData(), encoding: encoding)
    }
}

public enum ID: String, Codable {
    case atlas = "atlas"
    case aws = "aws"
    case betterstack = "betterstack"
    case github = "github"
    case meticulous = "meticulous"
    case sentry = "sentry"
}

public enum Method: String, Codable {
    case cli = "cli"
    case demo = "demo"
    case oauth = "oauth"
    case profile = "profile"
    case token = "token"
}

public enum IntegrationStatus: String, Codable {
    case connected = "connected"
    case demo = "demo"
    case disconnected = "disconnected"
    case error = "error"
    case skipped = "skipped"
}

// MARK: - IntegrationApproveToolsParams
public struct IntegrationApproveToolsParams: Codable {
    public let id: ID
    public let tools: [ToolElement]

    public init(id: ID, tools: [ToolElement]) {
        self.id = id
        self.tools = tools
    }
}

// MARK: IntegrationApproveToolsParams convenience initializers and mutators

public extension IntegrationApproveToolsParams {
    init(data: Data) throws {
        self = try newJSONDecoder().decode(IntegrationApproveToolsParams.self, from: data)
    }

    init(_ json: String, using encoding: String.Encoding = .utf8) throws {
        guard let data = json.data(using: encoding) else {
            throw NSError(domain: "JSONDecoding", code: 0, userInfo: nil)
        }
        try self.init(data: data)
    }

    init(fromURL url: URL) throws {
        try self.init(data: try Data(contentsOf: url))
    }

    func with(
        id: ID? = nil,
        tools: [ToolElement]? = nil
    ) -> IntegrationApproveToolsParams {
        return IntegrationApproveToolsParams(
            id: id ?? self.id,
            tools: tools ?? self.tools
        )
    }

    func jsonData() throws -> Data {
        return try newJSONEncoder().encode(self)
    }

    func jsonString(encoding: String.Encoding = .utf8) throws -> String? {
        return String(data: try self.jsonData(), encoding: encoding)
    }
}

// MARK: - ToolElement
public struct ToolElement: Codable {
    public let interactive: Interactive
    public let name: String
    public let oncall: Interactive

    public init(interactive: Interactive, name: String, oncall: Interactive) {
        self.interactive = interactive
        self.name = name
        self.oncall = oncall
    }
}

// MARK: ToolElement convenience initializers and mutators

public extension ToolElement {
    init(data: Data) throws {
        self = try newJSONDecoder().decode(ToolElement.self, from: data)
    }

    init(_ json: String, using encoding: String.Encoding = .utf8) throws {
        guard let data = json.data(using: encoding) else {
            throw NSError(domain: "JSONDecoding", code: 0, userInfo: nil)
        }
        try self.init(data: data)
    }

    init(fromURL url: URL) throws {
        try self.init(data: try Data(contentsOf: url))
    }

    func with(
        interactive: Interactive? = nil,
        name: String? = nil,
        oncall: Interactive? = nil
    ) -> ToolElement {
        return ToolElement(
            interactive: interactive ?? self.interactive,
            name: name ?? self.name,
            oncall: oncall ?? self.oncall
        )
    }

    func jsonData() throws -> Data {
        return try newJSONEncoder().encode(self)
    }

    func jsonString(encoding: String.Encoding = .utf8) throws -> String? {
        return String(data: try self.jsonData(), encoding: encoding)
    }
}

public enum Interactive: String, Codable {
    case allow = "allow"
    case ask = "ask"
    case deny = "deny"
}

// MARK: - IntegrationApproveToolsResult
public struct IntegrationApproveToolsResult: Codable {
    public let tools: [MCPToolInfo]

    public init(tools: [MCPToolInfo]) {
        self.tools = tools
    }
}

// MARK: IntegrationApproveToolsResult convenience initializers and mutators

public extension IntegrationApproveToolsResult {
    init(data: Data) throws {
        self = try newJSONDecoder().decode(IntegrationApproveToolsResult.self, from: data)
    }

    init(_ json: String, using encoding: String.Encoding = .utf8) throws {
        guard let data = json.data(using: encoding) else {
            throw NSError(domain: "JSONDecoding", code: 0, userInfo: nil)
        }
        try self.init(data: data)
    }

    init(fromURL url: URL) throws {
        try self.init(data: try Data(contentsOf: url))
    }

    func with(
        tools: [MCPToolInfo]? = nil
    ) -> IntegrationApproveToolsResult {
        return IntegrationApproveToolsResult(
            tools: tools ?? self.tools
        )
    }

    func jsonData() throws -> Data {
        return try newJSONEncoder().encode(self)
    }

    func jsonString(encoding: String.Encoding = .utf8) throws -> String? {
        return String(data: try self.jsonData(), encoding: encoding)
    }
}

// MARK: - MCPToolInfo
public struct MCPToolInfo: Codable {
    public let changed: Bool?
    public let description, hash: String
    public let interactive: Interactive
    public let name: String
    public let oncall: Interactive
    public let risk: Risk

    public init(changed: Bool?, description: String, hash: String, interactive: Interactive, name: String, oncall: Interactive, risk: Risk) {
        self.changed = changed
        self.description = description
        self.hash = hash
        self.interactive = interactive
        self.name = name
        self.oncall = oncall
        self.risk = risk
    }
}

// MARK: MCPToolInfo convenience initializers and mutators

public extension MCPToolInfo {
    init(data: Data) throws {
        self = try newJSONDecoder().decode(MCPToolInfo.self, from: data)
    }

    init(_ json: String, using encoding: String.Encoding = .utf8) throws {
        guard let data = json.data(using: encoding) else {
            throw NSError(domain: "JSONDecoding", code: 0, userInfo: nil)
        }
        try self.init(data: data)
    }

    init(fromURL url: URL) throws {
        try self.init(data: try Data(contentsOf: url))
    }

    func with(
        changed: Bool?? = nil,
        description: String? = nil,
        hash: String? = nil,
        interactive: Interactive? = nil,
        name: String? = nil,
        oncall: Interactive? = nil,
        risk: Risk? = nil
    ) -> MCPToolInfo {
        return MCPToolInfo(
            changed: changed ?? self.changed,
            description: description ?? self.description,
            hash: hash ?? self.hash,
            interactive: interactive ?? self.interactive,
            name: name ?? self.name,
            oncall: oncall ?? self.oncall,
            risk: risk ?? self.risk
        )
    }

    func jsonData() throws -> Data {
        return try newJSONEncoder().encode(self)
    }

    func jsonString(encoding: String.Encoding = .utf8) throws -> String? {
        return String(data: try self.jsonData(), encoding: encoding)
    }
}

public enum Risk: String, Codable {
    case destructive = "destructive"
    case read = "read"
    case write = "write"
}

// MARK: - IntegrationConnectParams
public struct IntegrationConnectParams: Codable {
    public let fields: [String: String]?
    public let id: ID
    public let method: Method

    public init(fields: [String: String]?, id: ID, method: Method) {
        self.fields = fields
        self.id = id
        self.method = method
    }
}

// MARK: IntegrationConnectParams convenience initializers and mutators

public extension IntegrationConnectParams {
    init(data: Data) throws {
        self = try newJSONDecoder().decode(IntegrationConnectParams.self, from: data)
    }

    init(_ json: String, using encoding: String.Encoding = .utf8) throws {
        guard let data = json.data(using: encoding) else {
            throw NSError(domain: "JSONDecoding", code: 0, userInfo: nil)
        }
        try self.init(data: data)
    }

    init(fromURL url: URL) throws {
        try self.init(data: try Data(contentsOf: url))
    }

    func with(
        fields: [String: String]?? = nil,
        id: ID? = nil,
        method: Method? = nil
    ) -> IntegrationConnectParams {
        return IntegrationConnectParams(
            fields: fields ?? self.fields,
            id: id ?? self.id,
            method: method ?? self.method
        )
    }

    func jsonData() throws -> Data {
        return try newJSONEncoder().encode(self)
    }

    func jsonString(encoding: String.Encoding = .utf8) throws -> String? {
        return String(data: try self.jsonData(), encoding: encoding)
    }
}

// MARK: - IntegrationConnectResult
public struct IntegrationConnectResult: Codable {
    public let integration: Integration

    public init(integration: Integration) {
        self.integration = integration
    }
}

// MARK: IntegrationConnectResult convenience initializers and mutators

public extension IntegrationConnectResult {
    init(data: Data) throws {
        self = try newJSONDecoder().decode(IntegrationConnectResult.self, from: data)
    }

    init(_ json: String, using encoding: String.Encoding = .utf8) throws {
        guard let data = json.data(using: encoding) else {
            throw NSError(domain: "JSONDecoding", code: 0, userInfo: nil)
        }
        try self.init(data: data)
    }

    init(fromURL url: URL) throws {
        try self.init(data: try Data(contentsOf: url))
    }

    func with(
        integration: Integration? = nil
    ) -> IntegrationConnectResult {
        return IntegrationConnectResult(
            integration: integration ?? self.integration
        )
    }

    func jsonData() throws -> Data {
        return try newJSONEncoder().encode(self)
    }

    func jsonString(encoding: String.Encoding = .utf8) throws -> String? {
        return String(data: try self.jsonData(), encoding: encoding)
    }
}

// MARK: - IntegrationDisconnectParams
public struct IntegrationDisconnectParams: Codable {
    public let id: ID

    public init(id: ID) {
        self.id = id
    }
}

// MARK: IntegrationDisconnectParams convenience initializers and mutators

public extension IntegrationDisconnectParams {
    init(data: Data) throws {
        self = try newJSONDecoder().decode(IntegrationDisconnectParams.self, from: data)
    }

    init(_ json: String, using encoding: String.Encoding = .utf8) throws {
        guard let data = json.data(using: encoding) else {
            throw NSError(domain: "JSONDecoding", code: 0, userInfo: nil)
        }
        try self.init(data: data)
    }

    init(fromURL url: URL) throws {
        try self.init(data: try Data(contentsOf: url))
    }

    func with(
        id: ID? = nil
    ) -> IntegrationDisconnectParams {
        return IntegrationDisconnectParams(
            id: id ?? self.id
        )
    }

    func jsonData() throws -> Data {
        return try newJSONEncoder().encode(self)
    }

    func jsonString(encoding: String.Encoding = .utf8) throws -> String? {
        return String(data: try self.jsonData(), encoding: encoding)
    }
}

// MARK: - IntegrationDisconnectResult
public struct IntegrationDisconnectResult: Codable {
    public let integration: Integration

    public init(integration: Integration) {
        self.integration = integration
    }
}

// MARK: IntegrationDisconnectResult convenience initializers and mutators

public extension IntegrationDisconnectResult {
    init(data: Data) throws {
        self = try newJSONDecoder().decode(IntegrationDisconnectResult.self, from: data)
    }

    init(_ json: String, using encoding: String.Encoding = .utf8) throws {
        guard let data = json.data(using: encoding) else {
            throw NSError(domain: "JSONDecoding", code: 0, userInfo: nil)
        }
        try self.init(data: data)
    }

    init(fromURL url: URL) throws {
        try self.init(data: try Data(contentsOf: url))
    }

    func with(
        integration: Integration? = nil
    ) -> IntegrationDisconnectResult {
        return IntegrationDisconnectResult(
            integration: integration ?? self.integration
        )
    }

    func jsonData() throws -> Data {
        return try newJSONEncoder().encode(self)
    }

    func jsonString(encoding: String.Encoding = .utf8) throws -> String? {
        return String(data: try self.jsonData(), encoding: encoding)
    }
}

// MARK: - IntegrationListParams
public struct IntegrationListParams: Codable {

    public init() {
    }
}

// MARK: IntegrationListParams convenience initializers and mutators

public extension IntegrationListParams {
    init(data: Data) throws {
        self = try newJSONDecoder().decode(IntegrationListParams.self, from: data)
    }

    init(_ json: String, using encoding: String.Encoding = .utf8) throws {
        guard let data = json.data(using: encoding) else {
            throw NSError(domain: "JSONDecoding", code: 0, userInfo: nil)
        }
        try self.init(data: data)
    }

    init(fromURL url: URL) throws {
        try self.init(data: try Data(contentsOf: url))
    }

    func with(
    ) -> IntegrationListParams {
        return IntegrationListParams(
        )
    }

    func jsonData() throws -> Data {
        return try newJSONEncoder().encode(self)
    }

    func jsonString(encoding: String.Encoding = .utf8) throws -> String? {
        return String(data: try self.jsonData(), encoding: encoding)
    }
}

// MARK: - IntegrationListResult
public struct IntegrationListResult: Codable {
    public let integrations: [Integration]

    public init(integrations: [Integration]) {
        self.integrations = integrations
    }
}

// MARK: IntegrationListResult convenience initializers and mutators

public extension IntegrationListResult {
    init(data: Data) throws {
        self = try newJSONDecoder().decode(IntegrationListResult.self, from: data)
    }

    init(_ json: String, using encoding: String.Encoding = .utf8) throws {
        guard let data = json.data(using: encoding) else {
            throw NSError(domain: "JSONDecoding", code: 0, userInfo: nil)
        }
        try self.init(data: data)
    }

    init(fromURL url: URL) throws {
        try self.init(data: try Data(contentsOf: url))
    }

    func with(
        integrations: [Integration]? = nil
    ) -> IntegrationListResult {
        return IntegrationListResult(
            integrations: integrations ?? self.integrations
        )
    }

    func jsonData() throws -> Data {
        return try newJSONEncoder().encode(self)
    }

    func jsonString(encoding: String.Encoding = .utf8) throws -> String? {
        return String(data: try self.jsonData(), encoding: encoding)
    }
}

// MARK: - IntegrationSkipParams
public struct IntegrationSkipParams: Codable {
    public let id: ID

    public init(id: ID) {
        self.id = id
    }
}

// MARK: IntegrationSkipParams convenience initializers and mutators

public extension IntegrationSkipParams {
    init(data: Data) throws {
        self = try newJSONDecoder().decode(IntegrationSkipParams.self, from: data)
    }

    init(_ json: String, using encoding: String.Encoding = .utf8) throws {
        guard let data = json.data(using: encoding) else {
            throw NSError(domain: "JSONDecoding", code: 0, userInfo: nil)
        }
        try self.init(data: data)
    }

    init(fromURL url: URL) throws {
        try self.init(data: try Data(contentsOf: url))
    }

    func with(
        id: ID? = nil
    ) -> IntegrationSkipParams {
        return IntegrationSkipParams(
            id: id ?? self.id
        )
    }

    func jsonData() throws -> Data {
        return try newJSONEncoder().encode(self)
    }

    func jsonString(encoding: String.Encoding = .utf8) throws -> String? {
        return String(data: try self.jsonData(), encoding: encoding)
    }
}

// MARK: - IntegrationSkipResult
public struct IntegrationSkipResult: Codable {
    public let integration: Integration

    public init(integration: Integration) {
        self.integration = integration
    }
}

// MARK: IntegrationSkipResult convenience initializers and mutators

public extension IntegrationSkipResult {
    init(data: Data) throws {
        self = try newJSONDecoder().decode(IntegrationSkipResult.self, from: data)
    }

    init(_ json: String, using encoding: String.Encoding = .utf8) throws {
        guard let data = json.data(using: encoding) else {
            throw NSError(domain: "JSONDecoding", code: 0, userInfo: nil)
        }
        try self.init(data: data)
    }

    init(fromURL url: URL) throws {
        try self.init(data: try Data(contentsOf: url))
    }

    func with(
        integration: Integration? = nil
    ) -> IntegrationSkipResult {
        return IntegrationSkipResult(
            integration: integration ?? self.integration
        )
    }

    func jsonData() throws -> Data {
        return try newJSONEncoder().encode(self)
    }

    func jsonString(encoding: String.Encoding = .utf8) throws -> String? {
        return String(data: try self.jsonData(), encoding: encoding)
    }
}

// MARK: - IntegrationTestParams
public struct IntegrationTestParams: Codable {
    public let id: ID

    public init(id: ID) {
        self.id = id
    }
}

// MARK: IntegrationTestParams convenience initializers and mutators

public extension IntegrationTestParams {
    init(data: Data) throws {
        self = try newJSONDecoder().decode(IntegrationTestParams.self, from: data)
    }

    init(_ json: String, using encoding: String.Encoding = .utf8) throws {
        guard let data = json.data(using: encoding) else {
            throw NSError(domain: "JSONDecoding", code: 0, userInfo: nil)
        }
        try self.init(data: data)
    }

    init(fromURL url: URL) throws {
        try self.init(data: try Data(contentsOf: url))
    }

    func with(
        id: ID? = nil
    ) -> IntegrationTestParams {
        return IntegrationTestParams(
            id: id ?? self.id
        )
    }

    func jsonData() throws -> Data {
        return try newJSONEncoder().encode(self)
    }

    func jsonString(encoding: String.Encoding = .utf8) throws -> String? {
        return String(data: try self.jsonData(), encoding: encoding)
    }
}

// MARK: - IntegrationTestResult
public struct IntegrationTestResult: Codable {
    public let detail: String
    public let integration: Integration

    public init(detail: String, integration: Integration) {
        self.detail = detail
        self.integration = integration
    }
}

// MARK: IntegrationTestResult convenience initializers and mutators

public extension IntegrationTestResult {
    init(data: Data) throws {
        self = try newJSONDecoder().decode(IntegrationTestResult.self, from: data)
    }

    init(_ json: String, using encoding: String.Encoding = .utf8) throws {
        guard let data = json.data(using: encoding) else {
            throw NSError(domain: "JSONDecoding", code: 0, userInfo: nil)
        }
        try self.init(data: data)
    }

    init(fromURL url: URL) throws {
        try self.init(data: try Data(contentsOf: url))
    }

    func with(
        detail: String? = nil,
        integration: Integration? = nil
    ) -> IntegrationTestResult {
        return IntegrationTestResult(
            detail: detail ?? self.detail,
            integration: integration ?? self.integration
        )
    }

    func jsonData() throws -> Data {
        return try newJSONEncoder().encode(self)
    }

    func jsonString(encoding: String.Encoding = .utf8) throws -> String? {
        return String(data: try self.jsonData(), encoding: encoding)
    }
}

// MARK: - IntegrationToolsParams
public struct IntegrationToolsParams: Codable {
    public let id: ID

    public init(id: ID) {
        self.id = id
    }
}

// MARK: IntegrationToolsParams convenience initializers and mutators

public extension IntegrationToolsParams {
    init(data: Data) throws {
        self = try newJSONDecoder().decode(IntegrationToolsParams.self, from: data)
    }

    init(_ json: String, using encoding: String.Encoding = .utf8) throws {
        guard let data = json.data(using: encoding) else {
            throw NSError(domain: "JSONDecoding", code: 0, userInfo: nil)
        }
        try self.init(data: data)
    }

    init(fromURL url: URL) throws {
        try self.init(data: try Data(contentsOf: url))
    }

    func with(
        id: ID? = nil
    ) -> IntegrationToolsParams {
        return IntegrationToolsParams(
            id: id ?? self.id
        )
    }

    func jsonData() throws -> Data {
        return try newJSONEncoder().encode(self)
    }

    func jsonString(encoding: String.Encoding = .utf8) throws -> String? {
        return String(data: try self.jsonData(), encoding: encoding)
    }
}

// MARK: - IntegrationToolsResult
public struct IntegrationToolsResult: Codable {
    public let tools: [MCPToolInfo]

    public init(tools: [MCPToolInfo]) {
        self.tools = tools
    }
}

// MARK: IntegrationToolsResult convenience initializers and mutators

public extension IntegrationToolsResult {
    init(data: Data) throws {
        self = try newJSONDecoder().decode(IntegrationToolsResult.self, from: data)
    }

    init(_ json: String, using encoding: String.Encoding = .utf8) throws {
        guard let data = json.data(using: encoding) else {
            throw NSError(domain: "JSONDecoding", code: 0, userInfo: nil)
        }
        try self.init(data: data)
    }

    init(fromURL url: URL) throws {
        try self.init(data: try Data(contentsOf: url))
    }

    func with(
        tools: [MCPToolInfo]? = nil
    ) -> IntegrationToolsResult {
        return IntegrationToolsResult(
            tools: tools ?? self.tools
        )
    }

    func jsonData() throws -> Data {
        return try newJSONEncoder().encode(self)
    }

    func jsonString(encoding: String.Encoding = .utf8) throws -> String? {
        return String(data: try self.jsonData(), encoding: encoding)
    }
}

// MARK: - ModelSetAuthParams
public struct ModelSetAuthParams: Codable {
    public let apiKey: String?
    public let mode: Mode

    public init(apiKey: String?, mode: Mode) {
        self.apiKey = apiKey
        self.mode = mode
    }
}

// MARK: ModelSetAuthParams convenience initializers and mutators

public extension ModelSetAuthParams {
    init(data: Data) throws {
        self = try newJSONDecoder().decode(ModelSetAuthParams.self, from: data)
    }

    init(_ json: String, using encoding: String.Encoding = .utf8) throws {
        guard let data = json.data(using: encoding) else {
            throw NSError(domain: "JSONDecoding", code: 0, userInfo: nil)
        }
        try self.init(data: data)
    }

    init(fromURL url: URL) throws {
        try self.init(data: try Data(contentsOf: url))
    }

    func with(
        apiKey: String?? = nil,
        mode: Mode? = nil
    ) -> ModelSetAuthParams {
        return ModelSetAuthParams(
            apiKey: apiKey ?? self.apiKey,
            mode: mode ?? self.mode
        )
    }

    func jsonData() throws -> Data {
        return try newJSONEncoder().encode(self)
    }

    func jsonString(encoding: String.Encoding = .utf8) throws -> String? {
        return String(data: try self.jsonData(), encoding: encoding)
    }
}

public enum Mode: String, Codable {
    case apiKey = "api-key"
    case localClaude = "local-claude"
    case unset = "unset"
}

// MARK: - ModelSetAuthResult
public struct ModelSetAuthResult: Codable {
    public let detail: String
    public let mode: Mode
    public let ok: Bool

    public init(detail: String, mode: Mode, ok: Bool) {
        self.detail = detail
        self.mode = mode
        self.ok = ok
    }
}

// MARK: ModelSetAuthResult convenience initializers and mutators

public extension ModelSetAuthResult {
    init(data: Data) throws {
        self = try newJSONDecoder().decode(ModelSetAuthResult.self, from: data)
    }

    init(_ json: String, using encoding: String.Encoding = .utf8) throws {
        guard let data = json.data(using: encoding) else {
            throw NSError(domain: "JSONDecoding", code: 0, userInfo: nil)
        }
        try self.init(data: data)
    }

    init(fromURL url: URL) throws {
        try self.init(data: try Data(contentsOf: url))
    }

    func with(
        detail: String? = nil,
        mode: Mode? = nil,
        ok: Bool? = nil
    ) -> ModelSetAuthResult {
        return ModelSetAuthResult(
            detail: detail ?? self.detail,
            mode: mode ?? self.mode,
            ok: ok ?? self.ok
        )
    }

    func jsonData() throws -> Data {
        return try newJSONEncoder().encode(self)
    }

    func jsonString(encoding: String.Encoding = .utf8) throws -> String? {
        return String(data: try self.jsonData(), encoding: encoding)
    }
}

// MARK: - NotifyApprovalRequested
public struct NotifyApprovalRequested: Codable {
    public let approval: Approval

    public init(approval: Approval) {
        self.approval = approval
    }
}

// MARK: NotifyApprovalRequested convenience initializers and mutators

public extension NotifyApprovalRequested {
    init(data: Data) throws {
        self = try newJSONDecoder().decode(NotifyApprovalRequested.self, from: data)
    }

    init(_ json: String, using encoding: String.Encoding = .utf8) throws {
        guard let data = json.data(using: encoding) else {
            throw NSError(domain: "JSONDecoding", code: 0, userInfo: nil)
        }
        try self.init(data: data)
    }

    init(fromURL url: URL) throws {
        try self.init(data: try Data(contentsOf: url))
    }

    func with(
        approval: Approval? = nil
    ) -> NotifyApprovalRequested {
        return NotifyApprovalRequested(
            approval: approval ?? self.approval
        )
    }

    func jsonData() throws -> Data {
        return try newJSONEncoder().encode(self)
    }

    func jsonString(encoding: String.Encoding = .utf8) throws -> String? {
        return String(data: try self.jsonData(), encoding: encoding)
    }
}

// MARK: - NotifyApprovalResolved
public struct NotifyApprovalResolved: Codable {
    public let approval: Approval

    public init(approval: Approval) {
        self.approval = approval
    }
}

// MARK: NotifyApprovalResolved convenience initializers and mutators

public extension NotifyApprovalResolved {
    init(data: Data) throws {
        self = try newJSONDecoder().decode(NotifyApprovalResolved.self, from: data)
    }

    init(_ json: String, using encoding: String.Encoding = .utf8) throws {
        guard let data = json.data(using: encoding) else {
            throw NSError(domain: "JSONDecoding", code: 0, userInfo: nil)
        }
        try self.init(data: data)
    }

    init(fromURL url: URL) throws {
        try self.init(data: try Data(contentsOf: url))
    }

    func with(
        approval: Approval? = nil
    ) -> NotifyApprovalResolved {
        return NotifyApprovalResolved(
            approval: approval ?? self.approval
        )
    }

    func jsonData() throws -> Data {
        return try newJSONEncoder().encode(self)
    }

    func jsonString(encoding: String.Encoding = .utf8) throws -> String? {
        return String(data: try self.jsonData(), encoding: encoding)
    }
}

// MARK: - NotifyBadgeChanged
public struct NotifyBadgeChanged: Codable {
    public let needsAction: Int

    public init(needsAction: Int) {
        self.needsAction = needsAction
    }
}

// MARK: NotifyBadgeChanged convenience initializers and mutators

public extension NotifyBadgeChanged {
    init(data: Data) throws {
        self = try newJSONDecoder().decode(NotifyBadgeChanged.self, from: data)
    }

    init(_ json: String, using encoding: String.Encoding = .utf8) throws {
        guard let data = json.data(using: encoding) else {
            throw NSError(domain: "JSONDecoding", code: 0, userInfo: nil)
        }
        try self.init(data: data)
    }

    init(fromURL url: URL) throws {
        try self.init(data: try Data(contentsOf: url))
    }

    func with(
        needsAction: Int? = nil
    ) -> NotifyBadgeChanged {
        return NotifyBadgeChanged(
            needsAction: needsAction ?? self.needsAction
        )
    }

    func jsonData() throws -> Data {
        return try newJSONEncoder().encode(self)
    }

    func jsonString(encoding: String.Encoding = .utf8) throws -> String? {
        return String(data: try self.jsonData(), encoding: encoding)
    }
}

// MARK: - NotifyCatalogChanged
public struct NotifyCatalogChanged: Codable {
    public let what: What

    public init(what: What) {
        self.what = what
    }
}

// MARK: NotifyCatalogChanged convenience initializers and mutators

public extension NotifyCatalogChanged {
    init(data: Data) throws {
        self = try newJSONDecoder().decode(NotifyCatalogChanged.self, from: data)
    }

    init(_ json: String, using encoding: String.Encoding = .utf8) throws {
        guard let data = json.data(using: encoding) else {
            throw NSError(domain: "JSONDecoding", code: 0, userInfo: nil)
        }
        try self.init(data: data)
    }

    init(fromURL url: URL) throws {
        try self.init(data: try Data(contentsOf: url))
    }

    func with(
        what: What? = nil
    ) -> NotifyCatalogChanged {
        return NotifyCatalogChanged(
            what: what ?? self.what
        )
    }

    func jsonData() throws -> Data {
        return try newJSONEncoder().encode(self)
    }

    func jsonString(encoding: String.Encoding = .utf8) throws -> String? {
        return String(data: try self.jsonData(), encoding: encoding)
    }
}

public enum What: String, Codable {
    case agents = "agents"
    case commands = "commands"
}

// MARK: - NotifyDoctorResult
public struct NotifyDoctorResult: Codable {
    public let checks: [DoctorCheck]
    public let ok: Bool

    public init(checks: [DoctorCheck], ok: Bool) {
        self.checks = checks
        self.ok = ok
    }
}

// MARK: NotifyDoctorResult convenience initializers and mutators

public extension NotifyDoctorResult {
    init(data: Data) throws {
        self = try newJSONDecoder().decode(NotifyDoctorResult.self, from: data)
    }

    init(_ json: String, using encoding: String.Encoding = .utf8) throws {
        guard let data = json.data(using: encoding) else {
            throw NSError(domain: "JSONDecoding", code: 0, userInfo: nil)
        }
        try self.init(data: data)
    }

    init(fromURL url: URL) throws {
        try self.init(data: try Data(contentsOf: url))
    }

    func with(
        checks: [DoctorCheck]? = nil,
        ok: Bool? = nil
    ) -> NotifyDoctorResult {
        return NotifyDoctorResult(
            checks: checks ?? self.checks,
            ok: ok ?? self.ok
        )
    }

    func jsonData() throws -> Data {
        return try newJSONEncoder().encode(self)
    }

    func jsonString(encoding: String.Encoding = .utf8) throws -> String? {
        return String(data: try self.jsonData(), encoding: encoding)
    }
}

// MARK: - NotifyEventAppended
public struct NotifyEventAppended: Codable {
    public let event: HarnessEvent

    public init(event: HarnessEvent) {
        self.event = event
    }
}

// MARK: NotifyEventAppended convenience initializers and mutators

public extension NotifyEventAppended {
    init(data: Data) throws {
        self = try newJSONDecoder().decode(NotifyEventAppended.self, from: data)
    }

    init(_ json: String, using encoding: String.Encoding = .utf8) throws {
        guard let data = json.data(using: encoding) else {
            throw NSError(domain: "JSONDecoding", code: 0, userInfo: nil)
        }
        try self.init(data: data)
    }

    init(fromURL url: URL) throws {
        try self.init(data: try Data(contentsOf: url))
    }

    func with(
        event: HarnessEvent? = nil
    ) -> NotifyEventAppended {
        return NotifyEventAppended(
            event: event ?? self.event
        )
    }

    func jsonData() throws -> Data {
        return try newJSONEncoder().encode(self)
    }

    func jsonString(encoding: String.Encoding = .utf8) throws -> String? {
        return String(data: try self.jsonData(), encoding: encoding)
    }
}

// MARK: - NotifyIntegrationStatus
public struct NotifyIntegrationStatus: Codable {
    public let integration: Integration

    public init(integration: Integration) {
        self.integration = integration
    }
}

// MARK: NotifyIntegrationStatus convenience initializers and mutators

public extension NotifyIntegrationStatus {
    init(data: Data) throws {
        self = try newJSONDecoder().decode(NotifyIntegrationStatus.self, from: data)
    }

    init(_ json: String, using encoding: String.Encoding = .utf8) throws {
        guard let data = json.data(using: encoding) else {
            throw NSError(domain: "JSONDecoding", code: 0, userInfo: nil)
        }
        try self.init(data: data)
    }

    init(fromURL url: URL) throws {
        try self.init(data: try Data(contentsOf: url))
    }

    func with(
        integration: Integration? = nil
    ) -> NotifyIntegrationStatus {
        return NotifyIntegrationStatus(
            integration: integration ?? self.integration
        )
    }

    func jsonData() throws -> Data {
        return try newJSONEncoder().encode(self)
    }

    func jsonString(encoding: String.Encoding = .utf8) throws -> String? {
        return String(data: try self.jsonData(), encoding: encoding)
    }
}

// MARK: - NotifyNotify
public struct NotifyNotify: Codable {
    public let body: String
    public let kind: NotifyNotifyKind
    public let sessionID: String?
    public let title: String

    public enum CodingKeys: String, CodingKey {
        case body, kind
        case sessionID = "sessionId"
        case title
    }

    public init(body: String, kind: NotifyNotifyKind, sessionID: String?, title: String) {
        self.body = body
        self.kind = kind
        self.sessionID = sessionID
        self.title = title
    }
}

// MARK: NotifyNotify convenience initializers and mutators

public extension NotifyNotify {
    init(data: Data) throws {
        self = try newJSONDecoder().decode(NotifyNotify.self, from: data)
    }

    init(_ json: String, using encoding: String.Encoding = .utf8) throws {
        guard let data = json.data(using: encoding) else {
            throw NSError(domain: "JSONDecoding", code: 0, userInfo: nil)
        }
        try self.init(data: data)
    }

    init(fromURL url: URL) throws {
        try self.init(data: try Data(contentsOf: url))
    }

    func with(
        body: String? = nil,
        kind: NotifyNotifyKind? = nil,
        sessionID: String?? = nil,
        title: String? = nil
    ) -> NotifyNotify {
        return NotifyNotify(
            body: body ?? self.body,
            kind: kind ?? self.kind,
            sessionID: sessionID ?? self.sessionID,
            title: title ?? self.title
        )
    }

    func jsonData() throws -> Data {
        return try newJSONEncoder().encode(self)
    }

    func jsonString(encoding: String.Encoding = .utf8) throws -> String? {
        return String(data: try self.jsonData(), encoding: encoding)
    }
}

public enum NotifyNotifyKind: String, Codable {
    case errored = "errored"
    case needsAnswer = "needs-answer"
    case needsApproval = "needs-approval"
    case oncall = "oncall"
}

// MARK: - NotifySessionUpdated
public struct NotifySessionUpdated: Codable {
    public let session: Session

    public init(session: Session) {
        self.session = session
    }
}

// MARK: NotifySessionUpdated convenience initializers and mutators

public extension NotifySessionUpdated {
    init(data: Data) throws {
        self = try newJSONDecoder().decode(NotifySessionUpdated.self, from: data)
    }

    init(_ json: String, using encoding: String.Encoding = .utf8) throws {
        guard let data = json.data(using: encoding) else {
            throw NSError(domain: "JSONDecoding", code: 0, userInfo: nil)
        }
        try self.init(data: data)
    }

    init(fromURL url: URL) throws {
        try self.init(data: try Data(contentsOf: url))
    }

    func with(
        session: Session? = nil
    ) -> NotifySessionUpdated {
        return NotifySessionUpdated(
            session: session ?? self.session
        )
    }

    func jsonData() throws -> Data {
        return try newJSONEncoder().encode(self)
    }

    func jsonString(encoding: String.Encoding = .utf8) throws -> String? {
        return String(data: try self.jsonData(), encoding: encoding)
    }
}

// MARK: - Session
public struct Session: Codable {
    public let agent, branch: String?
    public let closedAt: Int?
    public let createdAt: Int
    public let demo: Bool?
    public let group: Group
    public let id: String
    public let incidentID: String?
    public let kind: SessionKind
    public let projectPath: String
    public let sdkSession: String?
    public let state: State
    public let terminalHeld: Bool?
    public let title, worktreePath: String?

    public enum CodingKeys: String, CodingKey {
        case agent, branch, closedAt, createdAt, demo, group, id
        case incidentID = "incidentId"
        case kind, projectPath, sdkSession, state, terminalHeld, title, worktreePath
    }

    public init(agent: String?, branch: String?, closedAt: Int?, createdAt: Int, demo: Bool?, group: Group, id: String, incidentID: String?, kind: SessionKind, projectPath: String, sdkSession: String?, state: State, terminalHeld: Bool?, title: String?, worktreePath: String?) {
        self.agent = agent
        self.branch = branch
        self.closedAt = closedAt
        self.createdAt = createdAt
        self.demo = demo
        self.group = group
        self.id = id
        self.incidentID = incidentID
        self.kind = kind
        self.projectPath = projectPath
        self.sdkSession = sdkSession
        self.state = state
        self.terminalHeld = terminalHeld
        self.title = title
        self.worktreePath = worktreePath
    }
}

// MARK: Session convenience initializers and mutators

public extension Session {
    init(data: Data) throws {
        self = try newJSONDecoder().decode(Session.self, from: data)
    }

    init(_ json: String, using encoding: String.Encoding = .utf8) throws {
        guard let data = json.data(using: encoding) else {
            throw NSError(domain: "JSONDecoding", code: 0, userInfo: nil)
        }
        try self.init(data: data)
    }

    init(fromURL url: URL) throws {
        try self.init(data: try Data(contentsOf: url))
    }

    func with(
        agent: String?? = nil,
        branch: String?? = nil,
        closedAt: Int?? = nil,
        createdAt: Int? = nil,
        demo: Bool?? = nil,
        group: Group? = nil,
        id: String? = nil,
        incidentID: String?? = nil,
        kind: SessionKind? = nil,
        projectPath: String? = nil,
        sdkSession: String?? = nil,
        state: State? = nil,
        terminalHeld: Bool?? = nil,
        title: String?? = nil,
        worktreePath: String?? = nil
    ) -> Session {
        return Session(
            agent: agent ?? self.agent,
            branch: branch ?? self.branch,
            closedAt: closedAt ?? self.closedAt,
            createdAt: createdAt ?? self.createdAt,
            demo: demo ?? self.demo,
            group: group ?? self.group,
            id: id ?? self.id,
            incidentID: incidentID ?? self.incidentID,
            kind: kind ?? self.kind,
            projectPath: projectPath ?? self.projectPath,
            sdkSession: sdkSession ?? self.sdkSession,
            state: state ?? self.state,
            terminalHeld: terminalHeld ?? self.terminalHeld,
            title: title ?? self.title,
            worktreePath: worktreePath ?? self.worktreePath
        )
    }

    func jsonData() throws -> Data {
        return try newJSONEncoder().encode(self)
    }

    func jsonString(encoding: String.Encoding = .utf8) throws -> String? {
        return String(data: try self.jsonData(), encoding: encoding)
    }
}

public enum Group: String, Codable {
    case archived = "archived"
    case inProgress = "in-progress"
    case needsAction = "needs-action"
}

public enum SessionKind: String, Codable {
    case interactive = "interactive"
    case oncallFix = "oncall-fix"
    case oncallTriage = "oncall-triage"
}

public enum State: String, Codable {
    case archived = "archived"
    case errored = "errored"
    case needsAnswer = "needs-answer"
    case needsApproval = "needs-approval"
    case readyForReview = "ready-for-review"
    case running = "running"
    case starting = "starting"
}

// MARK: - OnboardingCompleteParams
public struct OnboardingCompleteParams: Codable {

    public init() {
    }
}

// MARK: OnboardingCompleteParams convenience initializers and mutators

public extension OnboardingCompleteParams {
    init(data: Data) throws {
        self = try newJSONDecoder().decode(OnboardingCompleteParams.self, from: data)
    }

    init(_ json: String, using encoding: String.Encoding = .utf8) throws {
        guard let data = json.data(using: encoding) else {
            throw NSError(domain: "JSONDecoding", code: 0, userInfo: nil)
        }
        try self.init(data: data)
    }

    init(fromURL url: URL) throws {
        try self.init(data: try Data(contentsOf: url))
    }

    func with(
    ) -> OnboardingCompleteParams {
        return OnboardingCompleteParams(
        )
    }

    func jsonData() throws -> Data {
        return try newJSONEncoder().encode(self)
    }

    func jsonString(encoding: String.Encoding = .utf8) throws -> String? {
        return String(data: try self.jsonData(), encoding: encoding)
    }
}

// MARK: - OnboardingCompleteResult
public struct OnboardingCompleteResult: Codable {
    public let state: OnboardingState

    public init(state: OnboardingState) {
        self.state = state
    }
}

// MARK: OnboardingCompleteResult convenience initializers and mutators

public extension OnboardingCompleteResult {
    init(data: Data) throws {
        self = try newJSONDecoder().decode(OnboardingCompleteResult.self, from: data)
    }

    init(_ json: String, using encoding: String.Encoding = .utf8) throws {
        guard let data = json.data(using: encoding) else {
            throw NSError(domain: "JSONDecoding", code: 0, userInfo: nil)
        }
        try self.init(data: data)
    }

    init(fromURL url: URL) throws {
        try self.init(data: try Data(contentsOf: url))
    }

    func with(
        state: OnboardingState? = nil
    ) -> OnboardingCompleteResult {
        return OnboardingCompleteResult(
            state: state ?? self.state
        )
    }

    func jsonData() throws -> Data {
        return try newJSONEncoder().encode(self)
    }

    func jsonString(encoding: String.Encoding = .utf8) throws -> String? {
        return String(data: try self.jsonData(), encoding: encoding)
    }
}

// MARK: - OnboardingState
public struct OnboardingState: Codable {
    public let complete: Bool
    public let connectedCount: Int
    public let modelAuth: Mode
    public let projectCount: Int
    public let step: Step

    public init(complete: Bool, connectedCount: Int, modelAuth: Mode, projectCount: Int, step: Step) {
        self.complete = complete
        self.connectedCount = connectedCount
        self.modelAuth = modelAuth
        self.projectCount = projectCount
        self.step = step
    }
}

// MARK: OnboardingState convenience initializers and mutators

public extension OnboardingState {
    init(data: Data) throws {
        self = try newJSONDecoder().decode(OnboardingState.self, from: data)
    }

    init(_ json: String, using encoding: String.Encoding = .utf8) throws {
        guard let data = json.data(using: encoding) else {
            throw NSError(domain: "JSONDecoding", code: 0, userInfo: nil)
        }
        try self.init(data: data)
    }

    init(fromURL url: URL) throws {
        try self.init(data: try Data(contentsOf: url))
    }

    func with(
        complete: Bool? = nil,
        connectedCount: Int? = nil,
        modelAuth: Mode? = nil,
        projectCount: Int? = nil,
        step: Step? = nil
    ) -> OnboardingState {
        return OnboardingState(
            complete: complete ?? self.complete,
            connectedCount: connectedCount ?? self.connectedCount,
            modelAuth: modelAuth ?? self.modelAuth,
            projectCount: projectCount ?? self.projectCount,
            step: step ?? self.step
        )
    }

    func jsonData() throws -> Data {
        return try newJSONEncoder().encode(self)
    }

    func jsonString(encoding: String.Encoding = .utf8) throws -> String? {
        return String(data: try self.jsonData(), encoding: encoding)
    }
}

public enum Step: String, Codable {
    case connectors = "connectors"
    case doctor = "doctor"
    case done = "done"
    case model = "model"
    case oncall = "oncall"
    case projects = "projects"
    case tools = "tools"
    case welcome = "welcome"
}

// MARK: - OnboardingResetParams
public struct OnboardingResetParams: Codable {

    public init() {
    }
}

// MARK: OnboardingResetParams convenience initializers and mutators

public extension OnboardingResetParams {
    init(data: Data) throws {
        self = try newJSONDecoder().decode(OnboardingResetParams.self, from: data)
    }

    init(_ json: String, using encoding: String.Encoding = .utf8) throws {
        guard let data = json.data(using: encoding) else {
            throw NSError(domain: "JSONDecoding", code: 0, userInfo: nil)
        }
        try self.init(data: data)
    }

    init(fromURL url: URL) throws {
        try self.init(data: try Data(contentsOf: url))
    }

    func with(
    ) -> OnboardingResetParams {
        return OnboardingResetParams(
        )
    }

    func jsonData() throws -> Data {
        return try newJSONEncoder().encode(self)
    }

    func jsonString(encoding: String.Encoding = .utf8) throws -> String? {
        return String(data: try self.jsonData(), encoding: encoding)
    }
}

// MARK: - OnboardingResetResult
public struct OnboardingResetResult: Codable {
    public let state: OnboardingState

    public init(state: OnboardingState) {
        self.state = state
    }
}

// MARK: OnboardingResetResult convenience initializers and mutators

public extension OnboardingResetResult {
    init(data: Data) throws {
        self = try newJSONDecoder().decode(OnboardingResetResult.self, from: data)
    }

    init(_ json: String, using encoding: String.Encoding = .utf8) throws {
        guard let data = json.data(using: encoding) else {
            throw NSError(domain: "JSONDecoding", code: 0, userInfo: nil)
        }
        try self.init(data: data)
    }

    init(fromURL url: URL) throws {
        try self.init(data: try Data(contentsOf: url))
    }

    func with(
        state: OnboardingState? = nil
    ) -> OnboardingResetResult {
        return OnboardingResetResult(
            state: state ?? self.state
        )
    }

    func jsonData() throws -> Data {
        return try newJSONEncoder().encode(self)
    }

    func jsonString(encoding: String.Encoding = .utf8) throws -> String? {
        return String(data: try self.jsonData(), encoding: encoding)
    }
}

// MARK: - OnboardingSetStepParams
public struct OnboardingSetStepParams: Codable {
    public let step: String

    public init(step: String) {
        self.step = step
    }
}

// MARK: OnboardingSetStepParams convenience initializers and mutators

public extension OnboardingSetStepParams {
    init(data: Data) throws {
        self = try newJSONDecoder().decode(OnboardingSetStepParams.self, from: data)
    }

    init(_ json: String, using encoding: String.Encoding = .utf8) throws {
        guard let data = json.data(using: encoding) else {
            throw NSError(domain: "JSONDecoding", code: 0, userInfo: nil)
        }
        try self.init(data: data)
    }

    init(fromURL url: URL) throws {
        try self.init(data: try Data(contentsOf: url))
    }

    func with(
        step: String? = nil
    ) -> OnboardingSetStepParams {
        return OnboardingSetStepParams(
            step: step ?? self.step
        )
    }

    func jsonData() throws -> Data {
        return try newJSONEncoder().encode(self)
    }

    func jsonString(encoding: String.Encoding = .utf8) throws -> String? {
        return String(data: try self.jsonData(), encoding: encoding)
    }
}

// MARK: - OnboardingSetStepResult
public struct OnboardingSetStepResult: Codable {
    public let state: OnboardingState

    public init(state: OnboardingState) {
        self.state = state
    }
}

// MARK: OnboardingSetStepResult convenience initializers and mutators

public extension OnboardingSetStepResult {
    init(data: Data) throws {
        self = try newJSONDecoder().decode(OnboardingSetStepResult.self, from: data)
    }

    init(_ json: String, using encoding: String.Encoding = .utf8) throws {
        guard let data = json.data(using: encoding) else {
            throw NSError(domain: "JSONDecoding", code: 0, userInfo: nil)
        }
        try self.init(data: data)
    }

    init(fromURL url: URL) throws {
        try self.init(data: try Data(contentsOf: url))
    }

    func with(
        state: OnboardingState? = nil
    ) -> OnboardingSetStepResult {
        return OnboardingSetStepResult(
            state: state ?? self.state
        )
    }

    func jsonData() throws -> Data {
        return try newJSONEncoder().encode(self)
    }

    func jsonString(encoding: String.Encoding = .utf8) throws -> String? {
        return String(data: try self.jsonData(), encoding: encoding)
    }
}

// MARK: - OnboardingStateParams
public struct OnboardingStateParams: Codable {

    public init() {
    }
}

// MARK: OnboardingStateParams convenience initializers and mutators

public extension OnboardingStateParams {
    init(data: Data) throws {
        self = try newJSONDecoder().decode(OnboardingStateParams.self, from: data)
    }

    init(_ json: String, using encoding: String.Encoding = .utf8) throws {
        guard let data = json.data(using: encoding) else {
            throw NSError(domain: "JSONDecoding", code: 0, userInfo: nil)
        }
        try self.init(data: data)
    }

    init(fromURL url: URL) throws {
        try self.init(data: try Data(contentsOf: url))
    }

    func with(
    ) -> OnboardingStateParams {
        return OnboardingStateParams(
        )
    }

    func jsonData() throws -> Data {
        return try newJSONEncoder().encode(self)
    }

    func jsonString(encoding: String.Encoding = .utf8) throws -> String? {
        return String(data: try self.jsonData(), encoding: encoding)
    }
}

// MARK: - OnboardingStateResult
public struct OnboardingStateResult: Codable {
    public let state: OnboardingState

    public init(state: OnboardingState) {
        self.state = state
    }
}

// MARK: OnboardingStateResult convenience initializers and mutators

public extension OnboardingStateResult {
    init(data: Data) throws {
        self = try newJSONDecoder().decode(OnboardingStateResult.self, from: data)
    }

    init(_ json: String, using encoding: String.Encoding = .utf8) throws {
        guard let data = json.data(using: encoding) else {
            throw NSError(domain: "JSONDecoding", code: 0, userInfo: nil)
        }
        try self.init(data: data)
    }

    init(fromURL url: URL) throws {
        try self.init(data: try Data(contentsOf: url))
    }

    func with(
        state: OnboardingState? = nil
    ) -> OnboardingStateResult {
        return OnboardingStateResult(
            state: state ?? self.state
        )
    }

    func jsonData() throws -> Data {
        return try newJSONEncoder().encode(self)
    }

    func jsonString(encoding: String.Encoding = .utf8) throws -> String? {
        return String(data: try self.jsonData(), encoding: encoding)
    }
}

// MARK: - OncallGradeParams
public struct OncallGradeParams: Codable {
    public let grade: Grade
    public let sessionID: String

    public enum CodingKeys: String, CodingKey {
        case grade
        case sessionID = "sessionId"
    }

    public init(grade: Grade, sessionID: String) {
        self.grade = grade
        self.sessionID = sessionID
    }
}

// MARK: OncallGradeParams convenience initializers and mutators

public extension OncallGradeParams {
    init(data: Data) throws {
        self = try newJSONDecoder().decode(OncallGradeParams.self, from: data)
    }

    init(_ json: String, using encoding: String.Encoding = .utf8) throws {
        guard let data = json.data(using: encoding) else {
            throw NSError(domain: "JSONDecoding", code: 0, userInfo: nil)
        }
        try self.init(data: data)
    }

    init(fromURL url: URL) throws {
        try self.init(data: try Data(contentsOf: url))
    }

    func with(
        grade: Grade? = nil,
        sessionID: String? = nil
    ) -> OncallGradeParams {
        return OncallGradeParams(
            grade: grade ?? self.grade,
            sessionID: sessionID ?? self.sessionID
        )
    }

    func jsonData() throws -> Data {
        return try newJSONEncoder().encode(self)
    }

    func jsonString(encoding: String.Encoding = .utf8) throws -> String? {
        return String(data: try self.jsonData(), encoding: encoding)
    }
}

public enum Grade: String, Codable {
    case gradeRight = "right"
    case ungraded = "ungraded"
    case wrong = "wrong"
}

// MARK: - OncallGradeResult
public struct OncallGradeResult: Codable {
    public let ok: Bool

    public init(ok: Bool) {
        self.ok = ok
    }
}

// MARK: OncallGradeResult convenience initializers and mutators

public extension OncallGradeResult {
    init(data: Data) throws {
        self = try newJSONDecoder().decode(OncallGradeResult.self, from: data)
    }

    init(_ json: String, using encoding: String.Encoding = .utf8) throws {
        guard let data = json.data(using: encoding) else {
            throw NSError(domain: "JSONDecoding", code: 0, userInfo: nil)
        }
        try self.init(data: data)
    }

    init(fromURL url: URL) throws {
        try self.init(data: try Data(contentsOf: url))
    }

    func with(
        ok: Bool? = nil
    ) -> OncallGradeResult {
        return OncallGradeResult(
            ok: ok ?? self.ok
        )
    }

    func jsonData() throws -> Data {
        return try newJSONEncoder().encode(self)
    }

    func jsonString(encoding: String.Encoding = .utf8) throws -> String? {
        return String(data: try self.jsonData(), encoding: encoding)
    }
}

// MARK: - OncallMetricsParams
public struct OncallMetricsParams: Codable {

    public init() {
    }
}

// MARK: OncallMetricsParams convenience initializers and mutators

public extension OncallMetricsParams {
    init(data: Data) throws {
        self = try newJSONDecoder().decode(OncallMetricsParams.self, from: data)
    }

    init(_ json: String, using encoding: String.Encoding = .utf8) throws {
        guard let data = json.data(using: encoding) else {
            throw NSError(domain: "JSONDecoding", code: 0, userInfo: nil)
        }
        try self.init(data: data)
    }

    init(fromURL url: URL) throws {
        try self.init(data: try Data(contentsOf: url))
    }

    func with(
    ) -> OncallMetricsParams {
        return OncallMetricsParams(
        )
    }

    func jsonData() throws -> Data {
        return try newJSONEncoder().encode(self)
    }

    func jsonString(encoding: String.Encoding = .utf8) throws -> String? {
        return String(data: try self.jsonData(), encoding: encoding)
    }
}

// MARK: - OncallMetricsResult
public struct OncallMetricsResult: Codable {
    public let oncallMetricsResultRight, total, ungraded, wrong: Int

    public enum CodingKeys: String, CodingKey {
        case oncallMetricsResultRight = "right"
        case total, ungraded, wrong
    }

    public init(oncallMetricsResultRight: Int, total: Int, ungraded: Int, wrong: Int) {
        self.oncallMetricsResultRight = oncallMetricsResultRight
        self.total = total
        self.ungraded = ungraded
        self.wrong = wrong
    }
}

// MARK: OncallMetricsResult convenience initializers and mutators

public extension OncallMetricsResult {
    init(data: Data) throws {
        self = try newJSONDecoder().decode(OncallMetricsResult.self, from: data)
    }

    init(_ json: String, using encoding: String.Encoding = .utf8) throws {
        guard let data = json.data(using: encoding) else {
            throw NSError(domain: "JSONDecoding", code: 0, userInfo: nil)
        }
        try self.init(data: data)
    }

    init(fromURL url: URL) throws {
        try self.init(data: try Data(contentsOf: url))
    }

    func with(
        oncallMetricsResultRight: Int? = nil,
        total: Int? = nil,
        ungraded: Int? = nil,
        wrong: Int? = nil
    ) -> OncallMetricsResult {
        return OncallMetricsResult(
            oncallMetricsResultRight: oncallMetricsResultRight ?? self.oncallMetricsResultRight,
            total: total ?? self.total,
            ungraded: ungraded ?? self.ungraded,
            wrong: wrong ?? self.wrong
        )
    }

    func jsonData() throws -> Data {
        return try newJSONEncoder().encode(self)
    }

    func jsonString(encoding: String.Encoding = .utf8) throws -> String? {
        return String(data: try self.jsonData(), encoding: encoding)
    }
}

// MARK: - OncallSetEnabledParams
public struct OncallSetEnabledParams: Codable {
    public let enabled: Bool

    public init(enabled: Bool) {
        self.enabled = enabled
    }
}

// MARK: OncallSetEnabledParams convenience initializers and mutators

public extension OncallSetEnabledParams {
    init(data: Data) throws {
        self = try newJSONDecoder().decode(OncallSetEnabledParams.self, from: data)
    }

    init(_ json: String, using encoding: String.Encoding = .utf8) throws {
        guard let data = json.data(using: encoding) else {
            throw NSError(domain: "JSONDecoding", code: 0, userInfo: nil)
        }
        try self.init(data: data)
    }

    init(fromURL url: URL) throws {
        try self.init(data: try Data(contentsOf: url))
    }

    func with(
        enabled: Bool? = nil
    ) -> OncallSetEnabledParams {
        return OncallSetEnabledParams(
            enabled: enabled ?? self.enabled
        )
    }

    func jsonData() throws -> Data {
        return try newJSONEncoder().encode(self)
    }

    func jsonString(encoding: String.Encoding = .utf8) throws -> String? {
        return String(data: try self.jsonData(), encoding: encoding)
    }
}

// MARK: - OncallSetEnabledResult
public struct OncallSetEnabledResult: Codable {
    public let enabled: Bool

    public init(enabled: Bool) {
        self.enabled = enabled
    }
}

// MARK: OncallSetEnabledResult convenience initializers and mutators

public extension OncallSetEnabledResult {
    init(data: Data) throws {
        self = try newJSONDecoder().decode(OncallSetEnabledResult.self, from: data)
    }

    init(_ json: String, using encoding: String.Encoding = .utf8) throws {
        guard let data = json.data(using: encoding) else {
            throw NSError(domain: "JSONDecoding", code: 0, userInfo: nil)
        }
        try self.init(data: data)
    }

    init(fromURL url: URL) throws {
        try self.init(data: try Data(contentsOf: url))
    }

    func with(
        enabled: Bool? = nil
    ) -> OncallSetEnabledResult {
        return OncallSetEnabledResult(
            enabled: enabled ?? self.enabled
        )
    }

    func jsonData() throws -> Data {
        return try newJSONEncoder().encode(self)
    }

    func jsonString(encoding: String.Encoding = .utf8) throws -> String? {
        return String(data: try self.jsonData(), encoding: encoding)
    }
}

// MARK: - OncallSimulateIncidentParams
public struct OncallSimulateIncidentParams: Codable {
    public let kind: Classification?

    public init(kind: Classification?) {
        self.kind = kind
    }
}

// MARK: OncallSimulateIncidentParams convenience initializers and mutators

public extension OncallSimulateIncidentParams {
    init(data: Data) throws {
        self = try newJSONDecoder().decode(OncallSimulateIncidentParams.self, from: data)
    }

    init(_ json: String, using encoding: String.Encoding = .utf8) throws {
        guard let data = json.data(using: encoding) else {
            throw NSError(domain: "JSONDecoding", code: 0, userInfo: nil)
        }
        try self.init(data: data)
    }

    init(fromURL url: URL) throws {
        try self.init(data: try Data(contentsOf: url))
    }

    func with(
        kind: Classification?? = nil
    ) -> OncallSimulateIncidentParams {
        return OncallSimulateIncidentParams(
            kind: kind ?? self.kind
        )
    }

    func jsonData() throws -> Data {
        return try newJSONEncoder().encode(self)
    }

    func jsonString(encoding: String.Encoding = .utf8) throws -> String? {
        return String(data: try self.jsonData(), encoding: encoding)
    }
}

public enum Classification: String, Codable {
    case code = "code"
    case infra = "infra"
    case unsure = "unsure"
}

// MARK: - OncallSimulateIncidentResult
public struct OncallSimulateIncidentResult: Codable {
    public let incidentID: String

    public enum CodingKeys: String, CodingKey {
        case incidentID = "incidentId"
    }

    public init(incidentID: String) {
        self.incidentID = incidentID
    }
}

// MARK: OncallSimulateIncidentResult convenience initializers and mutators

public extension OncallSimulateIncidentResult {
    init(data: Data) throws {
        self = try newJSONDecoder().decode(OncallSimulateIncidentResult.self, from: data)
    }

    init(_ json: String, using encoding: String.Encoding = .utf8) throws {
        guard let data = json.data(using: encoding) else {
            throw NSError(domain: "JSONDecoding", code: 0, userInfo: nil)
        }
        try self.init(data: data)
    }

    init(fromURL url: URL) throws {
        try self.init(data: try Data(contentsOf: url))
    }

    func with(
        incidentID: String? = nil
    ) -> OncallSimulateIncidentResult {
        return OncallSimulateIncidentResult(
            incidentID: incidentID ?? self.incidentID
        )
    }

    func jsonData() throws -> Data {
        return try newJSONEncoder().encode(self)
    }

    func jsonString(encoding: String.Encoding = .utf8) throws -> String? {
        return String(data: try self.jsonData(), encoding: encoding)
    }
}

// MARK: - Policy
public struct Policy: Codable {
    public let bash: Bash?
    public let oncall: Oncall?
    public let tools: [String: ToolValue]?
    public let version: Double

    public init(bash: Bash?, oncall: Oncall?, tools: [String: ToolValue]?, version: Double) {
        self.bash = bash
        self.oncall = oncall
        self.tools = tools
        self.version = version
    }
}

// MARK: Policy convenience initializers and mutators

public extension Policy {
    init(data: Data) throws {
        self = try newJSONDecoder().decode(Policy.self, from: data)
    }

    init(_ json: String, using encoding: String.Encoding = .utf8) throws {
        guard let data = json.data(using: encoding) else {
            throw NSError(domain: "JSONDecoding", code: 0, userInfo: nil)
        }
        try self.init(data: data)
    }

    init(fromURL url: URL) throws {
        try self.init(data: try Data(contentsOf: url))
    }

    func with(
        bash: Bash?? = nil,
        oncall: Oncall?? = nil,
        tools: [String: ToolValue]?? = nil,
        version: Double? = nil
    ) -> Policy {
        return Policy(
            bash: bash ?? self.bash,
            oncall: oncall ?? self.oncall,
            tools: tools ?? self.tools,
            version: version ?? self.version
        )
    }

    func jsonData() throws -> Data {
        return try newJSONEncoder().encode(self)
    }

    func jsonString(encoding: String.Encoding = .utf8) throws -> String? {
        return String(data: try self.jsonData(), encoding: encoding)
    }
}

// MARK: - Bash
public struct Bash: Codable {
    public let allow, deny: [String]?

    public init(allow: [String]?, deny: [String]?) {
        self.allow = allow
        self.deny = deny
    }
}

// MARK: Bash convenience initializers and mutators

public extension Bash {
    init(data: Data) throws {
        self = try newJSONDecoder().decode(Bash.self, from: data)
    }

    init(_ json: String, using encoding: String.Encoding = .utf8) throws {
        guard let data = json.data(using: encoding) else {
            throw NSError(domain: "JSONDecoding", code: 0, userInfo: nil)
        }
        try self.init(data: data)
    }

    init(fromURL url: URL) throws {
        try self.init(data: try Data(contentsOf: url))
    }

    func with(
        allow: [String]?? = nil,
        deny: [String]?? = nil
    ) -> Bash {
        return Bash(
            allow: allow ?? self.allow,
            deny: deny ?? self.deny
        )
    }

    func jsonData() throws -> Data {
        return try newJSONEncoder().encode(self)
    }

    func jsonString(encoding: String.Encoding = .utf8) throws -> String? {
        return String(data: try self.jsonData(), encoding: encoding)
    }
}

// MARK: - Oncall
public struct Oncall: Codable {
    public let logGroups: [String]?
    public let maxMinutes, maxTurns: Int?
    public let maxUsdPerIncident: Double?
    public let shadow: Bool?

    public init(logGroups: [String]?, maxMinutes: Int?, maxTurns: Int?, maxUsdPerIncident: Double?, shadow: Bool?) {
        self.logGroups = logGroups
        self.maxMinutes = maxMinutes
        self.maxTurns = maxTurns
        self.maxUsdPerIncident = maxUsdPerIncident
        self.shadow = shadow
    }
}

// MARK: Oncall convenience initializers and mutators

public extension Oncall {
    init(data: Data) throws {
        self = try newJSONDecoder().decode(Oncall.self, from: data)
    }

    init(_ json: String, using encoding: String.Encoding = .utf8) throws {
        guard let data = json.data(using: encoding) else {
            throw NSError(domain: "JSONDecoding", code: 0, userInfo: nil)
        }
        try self.init(data: data)
    }

    init(fromURL url: URL) throws {
        try self.init(data: try Data(contentsOf: url))
    }

    func with(
        logGroups: [String]?? = nil,
        maxMinutes: Int?? = nil,
        maxTurns: Int?? = nil,
        maxUsdPerIncident: Double?? = nil,
        shadow: Bool?? = nil
    ) -> Oncall {
        return Oncall(
            logGroups: logGroups ?? self.logGroups,
            maxMinutes: maxMinutes ?? self.maxMinutes,
            maxTurns: maxTurns ?? self.maxTurns,
            maxUsdPerIncident: maxUsdPerIncident ?? self.maxUsdPerIncident,
            shadow: shadow ?? self.shadow
        )
    }

    func jsonData() throws -> Data {
        return try newJSONEncoder().encode(self)
    }

    func jsonString(encoding: String.Encoding = .utf8) throws -> String? {
        return String(data: try self.jsonData(), encoding: encoding)
    }
}

// MARK: - ToolValue
public struct ToolValue: Codable {
    public let constraints: [String: JSONAny]?
    public let interactive, oncall: Interactive
    public let pin: String?
    public let risk: Risk

    public init(constraints: [String: JSONAny]?, interactive: Interactive, oncall: Interactive, pin: String?, risk: Risk) {
        self.constraints = constraints
        self.interactive = interactive
        self.oncall = oncall
        self.pin = pin
        self.risk = risk
    }
}

// MARK: ToolValue convenience initializers and mutators

public extension ToolValue {
    init(data: Data) throws {
        self = try newJSONDecoder().decode(ToolValue.self, from: data)
    }

    init(_ json: String, using encoding: String.Encoding = .utf8) throws {
        guard let data = json.data(using: encoding) else {
            throw NSError(domain: "JSONDecoding", code: 0, userInfo: nil)
        }
        try self.init(data: data)
    }

    init(fromURL url: URL) throws {
        try self.init(data: try Data(contentsOf: url))
    }

    func with(
        constraints: [String: JSONAny]?? = nil,
        interactive: Interactive? = nil,
        oncall: Interactive? = nil,
        pin: String?? = nil,
        risk: Risk? = nil
    ) -> ToolValue {
        return ToolValue(
            constraints: constraints ?? self.constraints,
            interactive: interactive ?? self.interactive,
            oncall: oncall ?? self.oncall,
            pin: pin ?? self.pin,
            risk: risk ?? self.risk
        )
    }

    func jsonData() throws -> Data {
        return try newJSONEncoder().encode(self)
    }

    func jsonString(encoding: String.Encoding = .utf8) throws -> String? {
        return String(data: try self.jsonData(), encoding: encoding)
    }
}

// MARK: - PolicyGetParams
public struct PolicyGetParams: Codable {

    public init() {
    }
}

// MARK: PolicyGetParams convenience initializers and mutators

public extension PolicyGetParams {
    init(data: Data) throws {
        self = try newJSONDecoder().decode(PolicyGetParams.self, from: data)
    }

    init(_ json: String, using encoding: String.Encoding = .utf8) throws {
        guard let data = json.data(using: encoding) else {
            throw NSError(domain: "JSONDecoding", code: 0, userInfo: nil)
        }
        try self.init(data: data)
    }

    init(fromURL url: URL) throws {
        try self.init(data: try Data(contentsOf: url))
    }

    func with(
    ) -> PolicyGetParams {
        return PolicyGetParams(
        )
    }

    func jsonData() throws -> Data {
        return try newJSONEncoder().encode(self)
    }

    func jsonString(encoding: String.Encoding = .utf8) throws -> String? {
        return String(data: try self.jsonData(), encoding: encoding)
    }
}

// MARK: - PolicyGetResult
public struct PolicyGetResult: Codable {
    public let error: String?
    public let policy: Policy
    public let valid: Bool

    public init(error: String?, policy: Policy, valid: Bool) {
        self.error = error
        self.policy = policy
        self.valid = valid
    }
}

// MARK: PolicyGetResult convenience initializers and mutators

public extension PolicyGetResult {
    init(data: Data) throws {
        self = try newJSONDecoder().decode(PolicyGetResult.self, from: data)
    }

    init(_ json: String, using encoding: String.Encoding = .utf8) throws {
        guard let data = json.data(using: encoding) else {
            throw NSError(domain: "JSONDecoding", code: 0, userInfo: nil)
        }
        try self.init(data: data)
    }

    init(fromURL url: URL) throws {
        try self.init(data: try Data(contentsOf: url))
    }

    func with(
        error: String?? = nil,
        policy: Policy? = nil,
        valid: Bool? = nil
    ) -> PolicyGetResult {
        return PolicyGetResult(
            error: error ?? self.error,
            policy: policy ?? self.policy,
            valid: valid ?? self.valid
        )
    }

    func jsonData() throws -> Data {
        return try newJSONEncoder().encode(self)
    }

    func jsonString(encoding: String.Encoding = .utf8) throws -> String? {
        return String(data: try self.jsonData(), encoding: encoding)
    }
}

// MARK: - PolicySetParams
public struct PolicySetParams: Codable {
    public let policy: Policy

    public init(policy: Policy) {
        self.policy = policy
    }
}

// MARK: PolicySetParams convenience initializers and mutators

public extension PolicySetParams {
    init(data: Data) throws {
        self = try newJSONDecoder().decode(PolicySetParams.self, from: data)
    }

    init(_ json: String, using encoding: String.Encoding = .utf8) throws {
        guard let data = json.data(using: encoding) else {
            throw NSError(domain: "JSONDecoding", code: 0, userInfo: nil)
        }
        try self.init(data: data)
    }

    init(fromURL url: URL) throws {
        try self.init(data: try Data(contentsOf: url))
    }

    func with(
        policy: Policy? = nil
    ) -> PolicySetParams {
        return PolicySetParams(
            policy: policy ?? self.policy
        )
    }

    func jsonData() throws -> Data {
        return try newJSONEncoder().encode(self)
    }

    func jsonString(encoding: String.Encoding = .utf8) throws -> String? {
        return String(data: try self.jsonData(), encoding: encoding)
    }
}

// MARK: - PolicySetResult
public struct PolicySetResult: Codable {
    public let policy: Policy

    public init(policy: Policy) {
        self.policy = policy
    }
}

// MARK: PolicySetResult convenience initializers and mutators

public extension PolicySetResult {
    init(data: Data) throws {
        self = try newJSONDecoder().decode(PolicySetResult.self, from: data)
    }

    init(_ json: String, using encoding: String.Encoding = .utf8) throws {
        guard let data = json.data(using: encoding) else {
            throw NSError(domain: "JSONDecoding", code: 0, userInfo: nil)
        }
        try self.init(data: data)
    }

    init(fromURL url: URL) throws {
        try self.init(data: try Data(contentsOf: url))
    }

    func with(
        policy: Policy? = nil
    ) -> PolicySetResult {
        return PolicySetResult(
            policy: policy ?? self.policy
        )
    }

    func jsonData() throws -> Data {
        return try newJSONEncoder().encode(self)
    }

    func jsonString(encoding: String.Encoding = .utf8) throws -> String? {
        return String(data: try self.jsonData(), encoding: encoding)
    }
}

// MARK: - ProjectAddParams
public struct ProjectAddParams: Codable {
    public let path: String

    public init(path: String) {
        self.path = path
    }
}

// MARK: ProjectAddParams convenience initializers and mutators

public extension ProjectAddParams {
    init(data: Data) throws {
        self = try newJSONDecoder().decode(ProjectAddParams.self, from: data)
    }

    init(_ json: String, using encoding: String.Encoding = .utf8) throws {
        guard let data = json.data(using: encoding) else {
            throw NSError(domain: "JSONDecoding", code: 0, userInfo: nil)
        }
        try self.init(data: data)
    }

    init(fromURL url: URL) throws {
        try self.init(data: try Data(contentsOf: url))
    }

    func with(
        path: String? = nil
    ) -> ProjectAddParams {
        return ProjectAddParams(
            path: path ?? self.path
        )
    }

    func jsonData() throws -> Data {
        return try newJSONEncoder().encode(self)
    }

    func jsonString(encoding: String.Encoding = .utf8) throws -> String? {
        return String(data: try self.jsonData(), encoding: encoding)
    }
}

// MARK: - ProjectAddResult
public struct ProjectAddResult: Codable {
    public let project: ProjectInfo

    public init(project: ProjectInfo) {
        self.project = project
    }
}

// MARK: ProjectAddResult convenience initializers and mutators

public extension ProjectAddResult {
    init(data: Data) throws {
        self = try newJSONDecoder().decode(ProjectAddResult.self, from: data)
    }

    init(_ json: String, using encoding: String.Encoding = .utf8) throws {
        guard let data = json.data(using: encoding) else {
            throw NSError(domain: "JSONDecoding", code: 0, userInfo: nil)
        }
        try self.init(data: data)
    }

    init(fromURL url: URL) throws {
        try self.init(data: try Data(contentsOf: url))
    }

    func with(
        project: ProjectInfo? = nil
    ) -> ProjectAddResult {
        return ProjectAddResult(
            project: project ?? self.project
        )
    }

    func jsonData() throws -> Data {
        return try newJSONEncoder().encode(self)
    }

    func jsonString(encoding: String.Encoding = .utf8) throws -> String? {
        return String(data: try self.jsonData(), encoding: encoding)
    }
}

// MARK: - ProjectInfo
public struct ProjectInfo: Codable {
    public let addedAt: Int
    public let defaultBranch: String?
    public let name, path: String

    public init(addedAt: Int, defaultBranch: String?, name: String, path: String) {
        self.addedAt = addedAt
        self.defaultBranch = defaultBranch
        self.name = name
        self.path = path
    }
}

// MARK: ProjectInfo convenience initializers and mutators

public extension ProjectInfo {
    init(data: Data) throws {
        self = try newJSONDecoder().decode(ProjectInfo.self, from: data)
    }

    init(_ json: String, using encoding: String.Encoding = .utf8) throws {
        guard let data = json.data(using: encoding) else {
            throw NSError(domain: "JSONDecoding", code: 0, userInfo: nil)
        }
        try self.init(data: data)
    }

    init(fromURL url: URL) throws {
        try self.init(data: try Data(contentsOf: url))
    }

    func with(
        addedAt: Int? = nil,
        defaultBranch: String?? = nil,
        name: String? = nil,
        path: String? = nil
    ) -> ProjectInfo {
        return ProjectInfo(
            addedAt: addedAt ?? self.addedAt,
            defaultBranch: defaultBranch ?? self.defaultBranch,
            name: name ?? self.name,
            path: path ?? self.path
        )
    }

    func jsonData() throws -> Data {
        return try newJSONEncoder().encode(self)
    }

    func jsonString(encoding: String.Encoding = .utf8) throws -> String? {
        return String(data: try self.jsonData(), encoding: encoding)
    }
}

// MARK: - ProjectListParams
public struct ProjectListParams: Codable {

    public init() {
    }
}

// MARK: ProjectListParams convenience initializers and mutators

public extension ProjectListParams {
    init(data: Data) throws {
        self = try newJSONDecoder().decode(ProjectListParams.self, from: data)
    }

    init(_ json: String, using encoding: String.Encoding = .utf8) throws {
        guard let data = json.data(using: encoding) else {
            throw NSError(domain: "JSONDecoding", code: 0, userInfo: nil)
        }
        try self.init(data: data)
    }

    init(fromURL url: URL) throws {
        try self.init(data: try Data(contentsOf: url))
    }

    func with(
    ) -> ProjectListParams {
        return ProjectListParams(
        )
    }

    func jsonData() throws -> Data {
        return try newJSONEncoder().encode(self)
    }

    func jsonString(encoding: String.Encoding = .utf8) throws -> String? {
        return String(data: try self.jsonData(), encoding: encoding)
    }
}

// MARK: - ProjectListResult
public struct ProjectListResult: Codable {
    public let projects: [ProjectInfo]

    public init(projects: [ProjectInfo]) {
        self.projects = projects
    }
}

// MARK: ProjectListResult convenience initializers and mutators

public extension ProjectListResult {
    init(data: Data) throws {
        self = try newJSONDecoder().decode(ProjectListResult.self, from: data)
    }

    init(_ json: String, using encoding: String.Encoding = .utf8) throws {
        guard let data = json.data(using: encoding) else {
            throw NSError(domain: "JSONDecoding", code: 0, userInfo: nil)
        }
        try self.init(data: data)
    }

    init(fromURL url: URL) throws {
        try self.init(data: try Data(contentsOf: url))
    }

    func with(
        projects: [ProjectInfo]? = nil
    ) -> ProjectListResult {
        return ProjectListResult(
            projects: projects ?? self.projects
        )
    }

    func jsonData() throws -> Data {
        return try newJSONEncoder().encode(self)
    }

    func jsonString(encoding: String.Encoding = .utf8) throws -> String? {
        return String(data: try self.jsonData(), encoding: encoding)
    }
}

// MARK: - ProjectRemoveParams
public struct ProjectRemoveParams: Codable {
    public let path: String

    public init(path: String) {
        self.path = path
    }
}

// MARK: ProjectRemoveParams convenience initializers and mutators

public extension ProjectRemoveParams {
    init(data: Data) throws {
        self = try newJSONDecoder().decode(ProjectRemoveParams.self, from: data)
    }

    init(_ json: String, using encoding: String.Encoding = .utf8) throws {
        guard let data = json.data(using: encoding) else {
            throw NSError(domain: "JSONDecoding", code: 0, userInfo: nil)
        }
        try self.init(data: data)
    }

    init(fromURL url: URL) throws {
        try self.init(data: try Data(contentsOf: url))
    }

    func with(
        path: String? = nil
    ) -> ProjectRemoveParams {
        return ProjectRemoveParams(
            path: path ?? self.path
        )
    }

    func jsonData() throws -> Data {
        return try newJSONEncoder().encode(self)
    }

    func jsonString(encoding: String.Encoding = .utf8) throws -> String? {
        return String(data: try self.jsonData(), encoding: encoding)
    }
}

// MARK: - ProjectRemoveResult
public struct ProjectRemoveResult: Codable {
    public let ok: Bool

    public init(ok: Bool) {
        self.ok = ok
    }
}

// MARK: ProjectRemoveResult convenience initializers and mutators

public extension ProjectRemoveResult {
    init(data: Data) throws {
        self = try newJSONDecoder().decode(ProjectRemoveResult.self, from: data)
    }

    init(_ json: String, using encoding: String.Encoding = .utf8) throws {
        guard let data = json.data(using: encoding) else {
            throw NSError(domain: "JSONDecoding", code: 0, userInfo: nil)
        }
        try self.init(data: data)
    }

    init(fromURL url: URL) throws {
        try self.init(data: try Data(contentsOf: url))
    }

    func with(
        ok: Bool? = nil
    ) -> ProjectRemoveResult {
        return ProjectRemoveResult(
            ok: ok ?? self.ok
        )
    }

    func jsonData() throws -> Data {
        return try newJSONEncoder().encode(self)
    }

    func jsonString(encoding: String.Encoding = .utf8) throws -> String? {
        return String(data: try self.jsonData(), encoding: encoding)
    }
}

// MARK: - SessionCloseParams
public struct SessionCloseParams: Codable {
    public let id: String
    public let removeWorktree: Bool?

    public init(id: String, removeWorktree: Bool?) {
        self.id = id
        self.removeWorktree = removeWorktree
    }
}

// MARK: SessionCloseParams convenience initializers and mutators

public extension SessionCloseParams {
    init(data: Data) throws {
        self = try newJSONDecoder().decode(SessionCloseParams.self, from: data)
    }

    init(_ json: String, using encoding: String.Encoding = .utf8) throws {
        guard let data = json.data(using: encoding) else {
            throw NSError(domain: "JSONDecoding", code: 0, userInfo: nil)
        }
        try self.init(data: data)
    }

    init(fromURL url: URL) throws {
        try self.init(data: try Data(contentsOf: url))
    }

    func with(
        id: String? = nil,
        removeWorktree: Bool?? = nil
    ) -> SessionCloseParams {
        return SessionCloseParams(
            id: id ?? self.id,
            removeWorktree: removeWorktree ?? self.removeWorktree
        )
    }

    func jsonData() throws -> Data {
        return try newJSONEncoder().encode(self)
    }

    func jsonString(encoding: String.Encoding = .utf8) throws -> String? {
        return String(data: try self.jsonData(), encoding: encoding)
    }
}

// MARK: - SessionCloseResult
public struct SessionCloseResult: Codable {
    public let session: Session

    public init(session: Session) {
        self.session = session
    }
}

// MARK: SessionCloseResult convenience initializers and mutators

public extension SessionCloseResult {
    init(data: Data) throws {
        self = try newJSONDecoder().decode(SessionCloseResult.self, from: data)
    }

    init(_ json: String, using encoding: String.Encoding = .utf8) throws {
        guard let data = json.data(using: encoding) else {
            throw NSError(domain: "JSONDecoding", code: 0, userInfo: nil)
        }
        try self.init(data: data)
    }

    init(fromURL url: URL) throws {
        try self.init(data: try Data(contentsOf: url))
    }

    func with(
        session: Session? = nil
    ) -> SessionCloseResult {
        return SessionCloseResult(
            session: session ?? self.session
        )
    }

    func jsonData() throws -> Data {
        return try newJSONEncoder().encode(self)
    }

    func jsonString(encoding: String.Encoding = .utf8) throws -> String? {
        return String(data: try self.jsonData(), encoding: encoding)
    }
}

// MARK: - SessionCreateParams
public struct SessionCreateParams: Codable {
    public let agent, branch: String?
    public let kind: SessionKind?
    public let project: String
    public let prompt, title: String?

    public init(agent: String?, branch: String?, kind: SessionKind?, project: String, prompt: String?, title: String?) {
        self.agent = agent
        self.branch = branch
        self.kind = kind
        self.project = project
        self.prompt = prompt
        self.title = title
    }
}

// MARK: SessionCreateParams convenience initializers and mutators

public extension SessionCreateParams {
    init(data: Data) throws {
        self = try newJSONDecoder().decode(SessionCreateParams.self, from: data)
    }

    init(_ json: String, using encoding: String.Encoding = .utf8) throws {
        guard let data = json.data(using: encoding) else {
            throw NSError(domain: "JSONDecoding", code: 0, userInfo: nil)
        }
        try self.init(data: data)
    }

    init(fromURL url: URL) throws {
        try self.init(data: try Data(contentsOf: url))
    }

    func with(
        agent: String?? = nil,
        branch: String?? = nil,
        kind: SessionKind?? = nil,
        project: String? = nil,
        prompt: String?? = nil,
        title: String?? = nil
    ) -> SessionCreateParams {
        return SessionCreateParams(
            agent: agent ?? self.agent,
            branch: branch ?? self.branch,
            kind: kind ?? self.kind,
            project: project ?? self.project,
            prompt: prompt ?? self.prompt,
            title: title ?? self.title
        )
    }

    func jsonData() throws -> Data {
        return try newJSONEncoder().encode(self)
    }

    func jsonString(encoding: String.Encoding = .utf8) throws -> String? {
        return String(data: try self.jsonData(), encoding: encoding)
    }
}

// MARK: - SessionCreateResult
public struct SessionCreateResult: Codable {
    public let session: Session

    public init(session: Session) {
        self.session = session
    }
}

// MARK: SessionCreateResult convenience initializers and mutators

public extension SessionCreateResult {
    init(data: Data) throws {
        self = try newJSONDecoder().decode(SessionCreateResult.self, from: data)
    }

    init(_ json: String, using encoding: String.Encoding = .utf8) throws {
        guard let data = json.data(using: encoding) else {
            throw NSError(domain: "JSONDecoding", code: 0, userInfo: nil)
        }
        try self.init(data: data)
    }

    init(fromURL url: URL) throws {
        try self.init(data: try Data(contentsOf: url))
    }

    func with(
        session: Session? = nil
    ) -> SessionCreateResult {
        return SessionCreateResult(
            session: session ?? self.session
        )
    }

    func jsonData() throws -> Data {
        return try newJSONEncoder().encode(self)
    }

    func jsonString(encoding: String.Encoding = .utf8) throws -> String? {
        return String(data: try self.jsonData(), encoding: encoding)
    }
}

// MARK: - SessionDiffParams
public struct SessionDiffParams: Codable {
    public let id: String

    public init(id: String) {
        self.id = id
    }
}

// MARK: SessionDiffParams convenience initializers and mutators

public extension SessionDiffParams {
    init(data: Data) throws {
        self = try newJSONDecoder().decode(SessionDiffParams.self, from: data)
    }

    init(_ json: String, using encoding: String.Encoding = .utf8) throws {
        guard let data = json.data(using: encoding) else {
            throw NSError(domain: "JSONDecoding", code: 0, userInfo: nil)
        }
        try self.init(data: data)
    }

    init(fromURL url: URL) throws {
        try self.init(data: try Data(contentsOf: url))
    }

    func with(
        id: String? = nil
    ) -> SessionDiffParams {
        return SessionDiffParams(
            id: id ?? self.id
        )
    }

    func jsonData() throws -> Data {
        return try newJSONEncoder().encode(self)
    }

    func jsonString(encoding: String.Encoding = .utf8) throws -> String? {
        return String(data: try self.jsonData(), encoding: encoding)
    }
}

// MARK: - SessionDiffResult
public struct SessionDiffResult: Codable {
    public let files: [File]
    public let patch: String

    public init(files: [File], patch: String) {
        self.files = files
        self.patch = patch
    }
}

// MARK: SessionDiffResult convenience initializers and mutators

public extension SessionDiffResult {
    init(data: Data) throws {
        self = try newJSONDecoder().decode(SessionDiffResult.self, from: data)
    }

    init(_ json: String, using encoding: String.Encoding = .utf8) throws {
        guard let data = json.data(using: encoding) else {
            throw NSError(domain: "JSONDecoding", code: 0, userInfo: nil)
        }
        try self.init(data: data)
    }

    init(fromURL url: URL) throws {
        try self.init(data: try Data(contentsOf: url))
    }

    func with(
        files: [File]? = nil,
        patch: String? = nil
    ) -> SessionDiffResult {
        return SessionDiffResult(
            files: files ?? self.files,
            patch: patch ?? self.patch
        )
    }

    func jsonData() throws -> Data {
        return try newJSONEncoder().encode(self)
    }

    func jsonString(encoding: String.Encoding = .utf8) throws -> String? {
        return String(data: try self.jsonData(), encoding: encoding)
    }
}

// MARK: - File
public struct File: Codable {
    public let added: Int
    public let path: String
    public let removed: Int

    public init(added: Int, path: String, removed: Int) {
        self.added = added
        self.path = path
        self.removed = removed
    }
}

// MARK: File convenience initializers and mutators

public extension File {
    init(data: Data) throws {
        self = try newJSONDecoder().decode(File.self, from: data)
    }

    init(_ json: String, using encoding: String.Encoding = .utf8) throws {
        guard let data = json.data(using: encoding) else {
            throw NSError(domain: "JSONDecoding", code: 0, userInfo: nil)
        }
        try self.init(data: data)
    }

    init(fromURL url: URL) throws {
        try self.init(data: try Data(contentsOf: url))
    }

    func with(
        added: Int? = nil,
        path: String? = nil,
        removed: Int? = nil
    ) -> File {
        return File(
            added: added ?? self.added,
            path: path ?? self.path,
            removed: removed ?? self.removed
        )
    }

    func jsonData() throws -> Data {
        return try newJSONEncoder().encode(self)
    }

    func jsonString(encoding: String.Encoding = .utf8) throws -> String? {
        return String(data: try self.jsonData(), encoding: encoding)
    }
}

// MARK: - SessionGetParams
public struct SessionGetParams: Codable {
    public let id: String

    public init(id: String) {
        self.id = id
    }
}

// MARK: SessionGetParams convenience initializers and mutators

public extension SessionGetParams {
    init(data: Data) throws {
        self = try newJSONDecoder().decode(SessionGetParams.self, from: data)
    }

    init(_ json: String, using encoding: String.Encoding = .utf8) throws {
        guard let data = json.data(using: encoding) else {
            throw NSError(domain: "JSONDecoding", code: 0, userInfo: nil)
        }
        try self.init(data: data)
    }

    init(fromURL url: URL) throws {
        try self.init(data: try Data(contentsOf: url))
    }

    func with(
        id: String? = nil
    ) -> SessionGetParams {
        return SessionGetParams(
            id: id ?? self.id
        )
    }

    func jsonData() throws -> Data {
        return try newJSONEncoder().encode(self)
    }

    func jsonString(encoding: String.Encoding = .utf8) throws -> String? {
        return String(data: try self.jsonData(), encoding: encoding)
    }
}

// MARK: - SessionGetResult
public struct SessionGetResult: Codable {
    public let session: Session

    public init(session: Session) {
        self.session = session
    }
}

// MARK: SessionGetResult convenience initializers and mutators

public extension SessionGetResult {
    init(data: Data) throws {
        self = try newJSONDecoder().decode(SessionGetResult.self, from: data)
    }

    init(_ json: String, using encoding: String.Encoding = .utf8) throws {
        guard let data = json.data(using: encoding) else {
            throw NSError(domain: "JSONDecoding", code: 0, userInfo: nil)
        }
        try self.init(data: data)
    }

    init(fromURL url: URL) throws {
        try self.init(data: try Data(contentsOf: url))
    }

    func with(
        session: Session? = nil
    ) -> SessionGetResult {
        return SessionGetResult(
            session: session ?? self.session
        )
    }

    func jsonData() throws -> Data {
        return try newJSONEncoder().encode(self)
    }

    func jsonString(encoding: String.Encoding = .utf8) throws -> String? {
        return String(data: try self.jsonData(), encoding: encoding)
    }
}

// MARK: - SessionHistoryParams
public struct SessionHistoryParams: Codable {
    public let before: Int?
    public let id: String
    public let limit: Int?

    public init(before: Int?, id: String, limit: Int?) {
        self.before = before
        self.id = id
        self.limit = limit
    }
}

// MARK: SessionHistoryParams convenience initializers and mutators

public extension SessionHistoryParams {
    init(data: Data) throws {
        self = try newJSONDecoder().decode(SessionHistoryParams.self, from: data)
    }

    init(_ json: String, using encoding: String.Encoding = .utf8) throws {
        guard let data = json.data(using: encoding) else {
            throw NSError(domain: "JSONDecoding", code: 0, userInfo: nil)
        }
        try self.init(data: data)
    }

    init(fromURL url: URL) throws {
        try self.init(data: try Data(contentsOf: url))
    }

    func with(
        before: Int?? = nil,
        id: String? = nil,
        limit: Int?? = nil
    ) -> SessionHistoryParams {
        return SessionHistoryParams(
            before: before ?? self.before,
            id: id ?? self.id,
            limit: limit ?? self.limit
        )
    }

    func jsonData() throws -> Data {
        return try newJSONEncoder().encode(self)
    }

    func jsonString(encoding: String.Encoding = .utf8) throws -> String? {
        return String(data: try self.jsonData(), encoding: encoding)
    }
}

// MARK: - SessionHistoryResult
public struct SessionHistoryResult: Codable {
    public let approvals: [Approval]
    public let events: [HarnessEvent]

    public init(approvals: [Approval], events: [HarnessEvent]) {
        self.approvals = approvals
        self.events = events
    }
}

// MARK: SessionHistoryResult convenience initializers and mutators

public extension SessionHistoryResult {
    init(data: Data) throws {
        self = try newJSONDecoder().decode(SessionHistoryResult.self, from: data)
    }

    init(_ json: String, using encoding: String.Encoding = .utf8) throws {
        guard let data = json.data(using: encoding) else {
            throw NSError(domain: "JSONDecoding", code: 0, userInfo: nil)
        }
        try self.init(data: data)
    }

    init(fromURL url: URL) throws {
        try self.init(data: try Data(contentsOf: url))
    }

    func with(
        approvals: [Approval]? = nil,
        events: [HarnessEvent]? = nil
    ) -> SessionHistoryResult {
        return SessionHistoryResult(
            approvals: approvals ?? self.approvals,
            events: events ?? self.events
        )
    }

    func jsonData() throws -> Data {
        return try newJSONEncoder().encode(self)
    }

    func jsonString(encoding: String.Encoding = .utf8) throws -> String? {
        return String(data: try self.jsonData(), encoding: encoding)
    }
}

// MARK: - SessionInterruptParams
public struct SessionInterruptParams: Codable {
    public let id: String

    public init(id: String) {
        self.id = id
    }
}

// MARK: SessionInterruptParams convenience initializers and mutators

public extension SessionInterruptParams {
    init(data: Data) throws {
        self = try newJSONDecoder().decode(SessionInterruptParams.self, from: data)
    }

    init(_ json: String, using encoding: String.Encoding = .utf8) throws {
        guard let data = json.data(using: encoding) else {
            throw NSError(domain: "JSONDecoding", code: 0, userInfo: nil)
        }
        try self.init(data: data)
    }

    init(fromURL url: URL) throws {
        try self.init(data: try Data(contentsOf: url))
    }

    func with(
        id: String? = nil
    ) -> SessionInterruptParams {
        return SessionInterruptParams(
            id: id ?? self.id
        )
    }

    func jsonData() throws -> Data {
        return try newJSONEncoder().encode(self)
    }

    func jsonString(encoding: String.Encoding = .utf8) throws -> String? {
        return String(data: try self.jsonData(), encoding: encoding)
    }
}

// MARK: - SessionInterruptResult
public struct SessionInterruptResult: Codable {
    public let ok: Bool

    public init(ok: Bool) {
        self.ok = ok
    }
}

// MARK: SessionInterruptResult convenience initializers and mutators

public extension SessionInterruptResult {
    init(data: Data) throws {
        self = try newJSONDecoder().decode(SessionInterruptResult.self, from: data)
    }

    init(_ json: String, using encoding: String.Encoding = .utf8) throws {
        guard let data = json.data(using: encoding) else {
            throw NSError(domain: "JSONDecoding", code: 0, userInfo: nil)
        }
        try self.init(data: data)
    }

    init(fromURL url: URL) throws {
        try self.init(data: try Data(contentsOf: url))
    }

    func with(
        ok: Bool? = nil
    ) -> SessionInterruptResult {
        return SessionInterruptResult(
            ok: ok ?? self.ok
        )
    }

    func jsonData() throws -> Data {
        return try newJSONEncoder().encode(self)
    }

    func jsonString(encoding: String.Encoding = .utf8) throws -> String? {
        return String(data: try self.jsonData(), encoding: encoding)
    }
}

// MARK: - SessionListParams
public struct SessionListParams: Codable {
    public let includeArchived: Bool?

    public init(includeArchived: Bool?) {
        self.includeArchived = includeArchived
    }
}

// MARK: SessionListParams convenience initializers and mutators

public extension SessionListParams {
    init(data: Data) throws {
        self = try newJSONDecoder().decode(SessionListParams.self, from: data)
    }

    init(_ json: String, using encoding: String.Encoding = .utf8) throws {
        guard let data = json.data(using: encoding) else {
            throw NSError(domain: "JSONDecoding", code: 0, userInfo: nil)
        }
        try self.init(data: data)
    }

    init(fromURL url: URL) throws {
        try self.init(data: try Data(contentsOf: url))
    }

    func with(
        includeArchived: Bool?? = nil
    ) -> SessionListParams {
        return SessionListParams(
            includeArchived: includeArchived ?? self.includeArchived
        )
    }

    func jsonData() throws -> Data {
        return try newJSONEncoder().encode(self)
    }

    func jsonString(encoding: String.Encoding = .utf8) throws -> String? {
        return String(data: try self.jsonData(), encoding: encoding)
    }
}

// MARK: - SessionListResult
public struct SessionListResult: Codable {
    public let sessions: [Session]

    public init(sessions: [Session]) {
        self.sessions = sessions
    }
}

// MARK: SessionListResult convenience initializers and mutators

public extension SessionListResult {
    init(data: Data) throws {
        self = try newJSONDecoder().decode(SessionListResult.self, from: data)
    }

    init(_ json: String, using encoding: String.Encoding = .utf8) throws {
        guard let data = json.data(using: encoding) else {
            throw NSError(domain: "JSONDecoding", code: 0, userInfo: nil)
        }
        try self.init(data: data)
    }

    init(fromURL url: URL) throws {
        try self.init(data: try Data(contentsOf: url))
    }

    func with(
        sessions: [Session]? = nil
    ) -> SessionListResult {
        return SessionListResult(
            sessions: sessions ?? self.sessions
        )
    }

    func jsonData() throws -> Data {
        return try newJSONEncoder().encode(self)
    }

    func jsonString(encoding: String.Encoding = .utf8) throws -> String? {
        return String(data: try self.jsonData(), encoding: encoding)
    }
}

// MARK: - SessionReopenParams
public struct SessionReopenParams: Codable {
    public let id: String

    public init(id: String) {
        self.id = id
    }
}

// MARK: SessionReopenParams convenience initializers and mutators

public extension SessionReopenParams {
    init(data: Data) throws {
        self = try newJSONDecoder().decode(SessionReopenParams.self, from: data)
    }

    init(_ json: String, using encoding: String.Encoding = .utf8) throws {
        guard let data = json.data(using: encoding) else {
            throw NSError(domain: "JSONDecoding", code: 0, userInfo: nil)
        }
        try self.init(data: data)
    }

    init(fromURL url: URL) throws {
        try self.init(data: try Data(contentsOf: url))
    }

    func with(
        id: String? = nil
    ) -> SessionReopenParams {
        return SessionReopenParams(
            id: id ?? self.id
        )
    }

    func jsonData() throws -> Data {
        return try newJSONEncoder().encode(self)
    }

    func jsonString(encoding: String.Encoding = .utf8) throws -> String? {
        return String(data: try self.jsonData(), encoding: encoding)
    }
}

// MARK: - SessionReopenResult
public struct SessionReopenResult: Codable {
    public let session: Session

    public init(session: Session) {
        self.session = session
    }
}

// MARK: SessionReopenResult convenience initializers and mutators

public extension SessionReopenResult {
    init(data: Data) throws {
        self = try newJSONDecoder().decode(SessionReopenResult.self, from: data)
    }

    init(_ json: String, using encoding: String.Encoding = .utf8) throws {
        guard let data = json.data(using: encoding) else {
            throw NSError(domain: "JSONDecoding", code: 0, userInfo: nil)
        }
        try self.init(data: data)
    }

    init(fromURL url: URL) throws {
        try self.init(data: try Data(contentsOf: url))
    }

    func with(
        session: Session? = nil
    ) -> SessionReopenResult {
        return SessionReopenResult(
            session: session ?? self.session
        )
    }

    func jsonData() throws -> Data {
        return try newJSONEncoder().encode(self)
    }

    func jsonString(encoding: String.Encoding = .utf8) throws -> String? {
        return String(data: try self.jsonData(), encoding: encoding)
    }
}

// MARK: - SessionSendParams
public struct SessionSendParams: Codable {
    public let id, text: String

    public init(id: String, text: String) {
        self.id = id
        self.text = text
    }
}

// MARK: SessionSendParams convenience initializers and mutators

public extension SessionSendParams {
    init(data: Data) throws {
        self = try newJSONDecoder().decode(SessionSendParams.self, from: data)
    }

    init(_ json: String, using encoding: String.Encoding = .utf8) throws {
        guard let data = json.data(using: encoding) else {
            throw NSError(domain: "JSONDecoding", code: 0, userInfo: nil)
        }
        try self.init(data: data)
    }

    init(fromURL url: URL) throws {
        try self.init(data: try Data(contentsOf: url))
    }

    func with(
        id: String? = nil,
        text: String? = nil
    ) -> SessionSendParams {
        return SessionSendParams(
            id: id ?? self.id,
            text: text ?? self.text
        )
    }

    func jsonData() throws -> Data {
        return try newJSONEncoder().encode(self)
    }

    func jsonString(encoding: String.Encoding = .utf8) throws -> String? {
        return String(data: try self.jsonData(), encoding: encoding)
    }
}

// MARK: - SessionSendResult
public struct SessionSendResult: Codable {
    public let ok: Bool

    public init(ok: Bool) {
        self.ok = ok
    }
}

// MARK: SessionSendResult convenience initializers and mutators

public extension SessionSendResult {
    init(data: Data) throws {
        self = try newJSONDecoder().decode(SessionSendResult.self, from: data)
    }

    init(_ json: String, using encoding: String.Encoding = .utf8) throws {
        guard let data = json.data(using: encoding) else {
            throw NSError(domain: "JSONDecoding", code: 0, userInfo: nil)
        }
        try self.init(data: data)
    }

    init(fromURL url: URL) throws {
        try self.init(data: try Data(contentsOf: url))
    }

    func with(
        ok: Bool? = nil
    ) -> SessionSendResult {
        return SessionSendResult(
            ok: ok ?? self.ok
        )
    }

    func jsonData() throws -> Data {
        return try newJSONEncoder().encode(self)
    }

    func jsonString(encoding: String.Encoding = .utf8) throws -> String? {
        return String(data: try self.jsonData(), encoding: encoding)
    }
}

// MARK: - TerminalOpenParams
public struct TerminalOpenParams: Codable {
    public let sessionID: String

    public enum CodingKeys: String, CodingKey {
        case sessionID = "sessionId"
    }

    public init(sessionID: String) {
        self.sessionID = sessionID
    }
}

// MARK: TerminalOpenParams convenience initializers and mutators

public extension TerminalOpenParams {
    init(data: Data) throws {
        self = try newJSONDecoder().decode(TerminalOpenParams.self, from: data)
    }

    init(_ json: String, using encoding: String.Encoding = .utf8) throws {
        guard let data = json.data(using: encoding) else {
            throw NSError(domain: "JSONDecoding", code: 0, userInfo: nil)
        }
        try self.init(data: data)
    }

    init(fromURL url: URL) throws {
        try self.init(data: try Data(contentsOf: url))
    }

    func with(
        sessionID: String? = nil
    ) -> TerminalOpenParams {
        return TerminalOpenParams(
            sessionID: sessionID ?? self.sessionID
        )
    }

    func jsonData() throws -> Data {
        return try newJSONEncoder().encode(self)
    }

    func jsonString(encoding: String.Encoding = .utf8) throws -> String? {
        return String(data: try self.jsonData(), encoding: encoding)
    }
}

// MARK: - TerminalOpenResult
public struct TerminalOpenResult: Codable {
    public let command: String
    public let held: Bool

    public init(command: String, held: Bool) {
        self.command = command
        self.held = held
    }
}

// MARK: TerminalOpenResult convenience initializers and mutators

public extension TerminalOpenResult {
    init(data: Data) throws {
        self = try newJSONDecoder().decode(TerminalOpenResult.self, from: data)
    }

    init(_ json: String, using encoding: String.Encoding = .utf8) throws {
        guard let data = json.data(using: encoding) else {
            throw NSError(domain: "JSONDecoding", code: 0, userInfo: nil)
        }
        try self.init(data: data)
    }

    init(fromURL url: URL) throws {
        try self.init(data: try Data(contentsOf: url))
    }

    func with(
        command: String? = nil,
        held: Bool? = nil
    ) -> TerminalOpenResult {
        return TerminalOpenResult(
            command: command ?? self.command,
            held: held ?? self.held
        )
    }

    func jsonData() throws -> Data {
        return try newJSONEncoder().encode(self)
    }

    func jsonString(encoding: String.Encoding = .utf8) throws -> String? {
        return String(data: try self.jsonData(), encoding: encoding)
    }
}

// MARK: - TerminalReleaseParams
public struct TerminalReleaseParams: Codable {
    public let sessionID: String

    public enum CodingKeys: String, CodingKey {
        case sessionID = "sessionId"
    }

    public init(sessionID: String) {
        self.sessionID = sessionID
    }
}

// MARK: TerminalReleaseParams convenience initializers and mutators

public extension TerminalReleaseParams {
    init(data: Data) throws {
        self = try newJSONDecoder().decode(TerminalReleaseParams.self, from: data)
    }

    init(_ json: String, using encoding: String.Encoding = .utf8) throws {
        guard let data = json.data(using: encoding) else {
            throw NSError(domain: "JSONDecoding", code: 0, userInfo: nil)
        }
        try self.init(data: data)
    }

    init(fromURL url: URL) throws {
        try self.init(data: try Data(contentsOf: url))
    }

    func with(
        sessionID: String? = nil
    ) -> TerminalReleaseParams {
        return TerminalReleaseParams(
            sessionID: sessionID ?? self.sessionID
        )
    }

    func jsonData() throws -> Data {
        return try newJSONEncoder().encode(self)
    }

    func jsonString(encoding: String.Encoding = .utf8) throws -> String? {
        return String(data: try self.jsonData(), encoding: encoding)
    }
}

// MARK: - TerminalReleaseResult
public struct TerminalReleaseResult: Codable {
    public let ok: Bool

    public init(ok: Bool) {
        self.ok = ok
    }
}

// MARK: TerminalReleaseResult convenience initializers and mutators

public extension TerminalReleaseResult {
    init(data: Data) throws {
        self = try newJSONDecoder().decode(TerminalReleaseResult.self, from: data)
    }

    init(_ json: String, using encoding: String.Encoding = .utf8) throws {
        guard let data = json.data(using: encoding) else {
            throw NSError(domain: "JSONDecoding", code: 0, userInfo: nil)
        }
        try self.init(data: data)
    }

    init(fromURL url: URL) throws {
        try self.init(data: try Data(contentsOf: url))
    }

    func with(
        ok: Bool? = nil
    ) -> TerminalReleaseResult {
        return TerminalReleaseResult(
            ok: ok ?? self.ok
        )
    }

    func jsonData() throws -> Data {
        return try newJSONEncoder().encode(self)
    }

    func jsonString(encoding: String.Encoding = .utf8) throws -> String? {
        return String(data: try self.jsonData(), encoding: encoding)
    }
}

// MARK: - TimelineListParams
public struct TimelineListParams: Codable {
    public let before: Int?
    public let limit: Int?
    public let severities: [Severity]?
    public let sources: [SourceElement]?

    public init(before: Int?, limit: Int?, severities: [Severity]?, sources: [SourceElement]?) {
        self.before = before
        self.limit = limit
        self.severities = severities
        self.sources = sources
    }
}

// MARK: TimelineListParams convenience initializers and mutators

public extension TimelineListParams {
    init(data: Data) throws {
        self = try newJSONDecoder().decode(TimelineListParams.self, from: data)
    }

    init(_ json: String, using encoding: String.Encoding = .utf8) throws {
        guard let data = json.data(using: encoding) else {
            throw NSError(domain: "JSONDecoding", code: 0, userInfo: nil)
        }
        try self.init(data: data)
    }

    init(fromURL url: URL) throws {
        try self.init(data: try Data(contentsOf: url))
    }

    func with(
        before: Int?? = nil,
        limit: Int?? = nil,
        severities: [Severity]?? = nil,
        sources: [SourceElement]?? = nil
    ) -> TimelineListParams {
        return TimelineListParams(
            before: before ?? self.before,
            limit: limit ?? self.limit,
            severities: severities ?? self.severities,
            sources: sources ?? self.sources
        )
    }

    func jsonData() throws -> Data {
        return try newJSONEncoder().encode(self)
    }

    func jsonString(encoding: String.Encoding = .utf8) throws -> String? {
        return String(data: try self.jsonData(), encoding: encoding)
    }
}

// MARK: - TimelineListResult
public struct TimelineListResult: Codable {
    public let events: [HarnessEvent]

    public init(events: [HarnessEvent]) {
        self.events = events
    }
}

// MARK: TimelineListResult convenience initializers and mutators

public extension TimelineListResult {
    init(data: Data) throws {
        self = try newJSONDecoder().decode(TimelineListResult.self, from: data)
    }

    init(_ json: String, using encoding: String.Encoding = .utf8) throws {
        guard let data = json.data(using: encoding) else {
            throw NSError(domain: "JSONDecoding", code: 0, userInfo: nil)
        }
        try self.init(data: data)
    }

    init(fromURL url: URL) throws {
        try self.init(data: try Data(contentsOf: url))
    }

    func with(
        events: [HarnessEvent]? = nil
    ) -> TimelineListResult {
        return TimelineListResult(
            events: events ?? self.events
        )
    }

    func jsonData() throws -> Data {
        return try newJSONEncoder().encode(self)
    }

    func jsonString(encoding: String.Encoding = .utf8) throws -> String? {
        return String(data: try self.jsonData(), encoding: encoding)
    }
}

// MARK: - TriageResult
public struct TriageResult: Codable {
    public let classification: Classification
    public let confidence: Double
    public let evidence: [Evidence]
    public let nextSteps: [String]
    public let summary: String
    public let suspectedCommit: String?
    public let timeline: [String]

    public init(classification: Classification, confidence: Double, evidence: [Evidence], nextSteps: [String], summary: String, suspectedCommit: String?, timeline: [String]) {
        self.classification = classification
        self.confidence = confidence
        self.evidence = evidence
        self.nextSteps = nextSteps
        self.summary = summary
        self.suspectedCommit = suspectedCommit
        self.timeline = timeline
    }
}

// MARK: TriageResult convenience initializers and mutators

public extension TriageResult {
    init(data: Data) throws {
        self = try newJSONDecoder().decode(TriageResult.self, from: data)
    }

    init(_ json: String, using encoding: String.Encoding = .utf8) throws {
        guard let data = json.data(using: encoding) else {
            throw NSError(domain: "JSONDecoding", code: 0, userInfo: nil)
        }
        try self.init(data: data)
    }

    init(fromURL url: URL) throws {
        try self.init(data: try Data(contentsOf: url))
    }

    func with(
        classification: Classification? = nil,
        confidence: Double? = nil,
        evidence: [Evidence]? = nil,
        nextSteps: [String]? = nil,
        summary: String? = nil,
        suspectedCommit: String?? = nil,
        timeline: [String]? = nil
    ) -> TriageResult {
        return TriageResult(
            classification: classification ?? self.classification,
            confidence: confidence ?? self.confidence,
            evidence: evidence ?? self.evidence,
            nextSteps: nextSteps ?? self.nextSteps,
            summary: summary ?? self.summary,
            suspectedCommit: suspectedCommit ?? self.suspectedCommit,
            timeline: timeline ?? self.timeline
        )
    }

    func jsonData() throws -> Data {
        return try newJSONEncoder().encode(self)
    }

    func jsonString(encoding: String.Encoding = .utf8) throws -> String? {
        return String(data: try self.jsonData(), encoding: encoding)
    }
}

// MARK: - Evidence
public struct Evidence: Codable {
    public let excerpt, source: String
    public let url: String?

    public init(excerpt: String, source: String, url: String?) {
        self.excerpt = excerpt
        self.source = source
        self.url = url
    }
}

// MARK: Evidence convenience initializers and mutators

public extension Evidence {
    init(data: Data) throws {
        self = try newJSONDecoder().decode(Evidence.self, from: data)
    }

    init(_ json: String, using encoding: String.Encoding = .utf8) throws {
        guard let data = json.data(using: encoding) else {
            throw NSError(domain: "JSONDecoding", code: 0, userInfo: nil)
        }
        try self.init(data: data)
    }

    init(fromURL url: URL) throws {
        try self.init(data: try Data(contentsOf: url))
    }

    func with(
        excerpt: String? = nil,
        source: String? = nil,
        url: String?? = nil
    ) -> Evidence {
        return Evidence(
            excerpt: excerpt ?? self.excerpt,
            source: source ?? self.source,
            url: url ?? self.url
        )
    }

    func jsonData() throws -> Data {
        return try newJSONEncoder().encode(self)
    }

    func jsonString(encoding: String.Encoding = .utf8) throws -> String? {
        return String(data: try self.jsonData(), encoding: encoding)
    }
}

// MARK: - Helper functions for creating encoders and decoders

func newJSONDecoder() -> JSONDecoder {
    let decoder = JSONDecoder()
    if #available(iOS 10.0, OSX 10.12, tvOS 10.0, watchOS 3.0, *) {
        decoder.dateDecodingStrategy = .iso8601
    }
    return decoder
}

func newJSONEncoder() -> JSONEncoder {
    let encoder = JSONEncoder()
    if #available(iOS 10.0, OSX 10.12, tvOS 10.0, watchOS 3.0, *) {
        encoder.dateEncodingStrategy = .iso8601
    }
    return encoder
}

// MARK: - Encode/decode helpers

public class JSONNull: Codable, Hashable {

    public static func == (lhs: JSONNull, rhs: JSONNull) -> Bool {
            return true
    }

    public var hashValue: Int {
            return 0
    }

    public func hash(into hasher: inout Hasher) {
            // No-op
    }

    public init() {}

    public required init(from decoder: Decoder) throws {
            let container = try decoder.singleValueContainer()
            if !container.decodeNil() {
                    throw DecodingError.typeMismatch(JSONNull.self, DecodingError.Context(codingPath: decoder.codingPath, debugDescription: "Wrong type for JSONNull"))
            }
    }

    public func encode(to encoder: Encoder) throws {
            var container = encoder.singleValueContainer()
            try container.encodeNil()
    }
}

class JSONCodingKey: CodingKey {
    let key: String

    required init?(intValue: Int) {
            return nil
    }

    required init?(stringValue: String) {
            key = stringValue
    }

    var intValue: Int? {
            return nil
    }

    var stringValue: String {
            return key
    }
}

public class JSONAny: Codable {

    public let value: Any

    static func decodingError(forCodingPath codingPath: [CodingKey]) -> DecodingError {
            let context = DecodingError.Context(codingPath: codingPath, debugDescription: "Cannot decode JSONAny")
            return DecodingError.typeMismatch(JSONAny.self, context)
    }

    static func encodingError(forValue value: Any, codingPath: [CodingKey]) -> EncodingError {
            let context = EncodingError.Context(codingPath: codingPath, debugDescription: "Cannot encode JSONAny")
            return EncodingError.invalidValue(value, context)
    }

    static func decode(from container: SingleValueDecodingContainer) throws -> Any {
            if let value = try? container.decode(Bool.self) {
                    return value
            }
            if let value = try? container.decode(Int64.self) {
                    return value
            }
            if let value = try? container.decode(Double.self) {
                    return value
            }
            if let value = try? container.decode(String.self) {
                    return value
            }
            if container.decodeNil() {
                    return JSONNull()
            }
            throw decodingError(forCodingPath: container.codingPath)
    }

    static func decode(from container: inout UnkeyedDecodingContainer) throws -> Any {
            if let value = try? container.decode(Bool.self) {
                    return value
            }
            if let value = try? container.decode(Int64.self) {
                    return value
            }
            if let value = try? container.decode(Double.self) {
                    return value
            }
            if let value = try? container.decode(String.self) {
                    return value
            }
            if let value = try? container.decodeNil() {
                    if value {
                            return JSONNull()
                    }
            }
            if var container = try? container.nestedUnkeyedContainer() {
                    return try decodeArray(from: &container)
            }
            if var container = try? container.nestedContainer(keyedBy: JSONCodingKey.self) {
                    return try decodeDictionary(from: &container)
            }
            throw decodingError(forCodingPath: container.codingPath)
    }

    static func decode(from container: inout KeyedDecodingContainer<JSONCodingKey>, forKey key: JSONCodingKey) throws -> Any {
            if let value = try? container.decode(Bool.self, forKey: key) {
                    return value
            }
            if let value = try? container.decode(Int64.self, forKey: key) {
                    return value
            }
            if let value = try? container.decode(Double.self, forKey: key) {
                    return value
            }
            if let value = try? container.decode(String.self, forKey: key) {
                    return value
            }
            if let value = try? container.decodeNil(forKey: key) {
                    if value {
                            return JSONNull()
                    }
            }
            if var container = try? container.nestedUnkeyedContainer(forKey: key) {
                    return try decodeArray(from: &container)
            }
            if var container = try? container.nestedContainer(keyedBy: JSONCodingKey.self, forKey: key) {
                    return try decodeDictionary(from: &container)
            }
            throw decodingError(forCodingPath: container.codingPath)
    }

    static func decodeArray(from container: inout UnkeyedDecodingContainer) throws -> [Any] {
            var arr: [Any] = []
            while !container.isAtEnd {
                    let value = try decode(from: &container)
                    arr.append(value)
            }
            return arr
    }

    static func decodeDictionary(from container: inout KeyedDecodingContainer<JSONCodingKey>) throws -> [String: Any] {
            var dict = [String: Any]()
            for key in container.allKeys {
                    let value = try decode(from: &container, forKey: key)
                    dict[key.stringValue] = value
            }
            return dict
    }

    static func encode(to container: inout UnkeyedEncodingContainer, array: [Any]) throws {
            for value in array {
                    if let value = value as? Bool {
                            try container.encode(value)
                    } else if let value = value as? Int64 {
                            try container.encode(value)
                    } else if let value = value as? Double {
                            try container.encode(value)
                    } else if let value = value as? String {
                            try container.encode(value)
                    } else if value is JSONNull {
                            try container.encodeNil()
                    } else if let value = value as? [Any] {
                            var container = container.nestedUnkeyedContainer()
                            try encode(to: &container, array: value)
                    } else if let value = value as? [String: Any] {
                            var container = container.nestedContainer(keyedBy: JSONCodingKey.self)
                            try encode(to: &container, dictionary: value)
                    } else {
                            throw encodingError(forValue: value, codingPath: container.codingPath)
                    }
            }
    }

    static func encode(to container: inout KeyedEncodingContainer<JSONCodingKey>, dictionary: [String: Any]) throws {
            for (key, value) in dictionary {
                    let key = JSONCodingKey(stringValue: key)!
                    if let value = value as? Bool {
                            try container.encode(value, forKey: key)
                    } else if let value = value as? Int64 {
                            try container.encode(value, forKey: key)
                    } else if let value = value as? Double {
                            try container.encode(value, forKey: key)
                    } else if let value = value as? String {
                            try container.encode(value, forKey: key)
                    } else if value is JSONNull {
                            try container.encodeNil(forKey: key)
                    } else if let value = value as? [Any] {
                            var container = container.nestedUnkeyedContainer(forKey: key)
                            try encode(to: &container, array: value)
                    } else if let value = value as? [String: Any] {
                            var container = container.nestedContainer(keyedBy: JSONCodingKey.self, forKey: key)
                            try encode(to: &container, dictionary: value)
                    } else {
                            throw encodingError(forValue: value, codingPath: container.codingPath)
                    }
            }
    }

    static func encode(to container: inout SingleValueEncodingContainer, value: Any) throws {
            if let value = value as? Bool {
                    try container.encode(value)
            } else if let value = value as? Int64 {
                    try container.encode(value)
            } else if let value = value as? Double {
                    try container.encode(value)
            } else if let value = value as? String {
                    try container.encode(value)
            } else if value is JSONNull {
                    try container.encodeNil()
            } else {
                    throw encodingError(forValue: value, codingPath: container.codingPath)
            }
    }

    public required init(from decoder: Decoder) throws {
            if var arrayContainer = try? decoder.unkeyedContainer() {
                    self.value = try JSONAny.decodeArray(from: &arrayContainer)
            } else if var container = try? decoder.container(keyedBy: JSONCodingKey.self) {
                    self.value = try JSONAny.decodeDictionary(from: &container)
            } else {
                    let container = try decoder.singleValueContainer()
                    self.value = try JSONAny.decode(from: container)
            }
    }

    public func encode(to encoder: Encoder) throws {
            if let arr = self.value as? [Any] {
                    var container = encoder.unkeyedContainer()
                    try JSONAny.encode(to: &container, array: arr)
            } else if let dict = self.value as? [String: Any] {
                    var container = encoder.container(keyedBy: JSONCodingKey.self)
                    try JSONAny.encode(to: &container, dictionary: dict)
            } else {
                    var container = encoder.singleValueContainer()
                    try JSONAny.encode(to: &container, value: self.value)
            }
    }
}
