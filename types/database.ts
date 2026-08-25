export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type WorkspaceStatus =
  | "intro"
  | "active"
  | "submitted"
  | "evaluated"
  | "abandoned";

export type ArtifactKind = "doc" | "log" | "code" | "report" | "other";

export type AgentKind = "coworker" | "manager" | "other";

export type MessageSender = "candidate" | "agent";

export type ActivityEventType =
  | "workspace_started"
  | "intro_completed"
  | "task_started"
  | "file_opened"
  | "artifact_viewed"
  | "log_viewed"
  | "customer_report_viewed"
  | "note_added"
  | "message_sent"
  | "ai_message_received"
  | "decision_created"
  | "decision_updated"
  | "submission_started"
  | "submission_created";

export type SubmissionStatus = "draft" | "submitted";

export type DecisionConfidence = "low" | "medium" | "high";

export type QualityRating = "low" | "medium" | "high";

export type HireSignal = "no" | "lean_no" | "lean_yes" | "yes";

export type Database = {
  public: {
    Tables: {
      users: {
        Row: {
          id: string;
          email: string;
          full_name: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id: string;
          email: string;
          full_name?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          email?: string;
          full_name?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      companies: {
        Row: {
          id: string;
          name: string;
          slug: string;
          description: string | null;
          industry: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          name: string;
          slug: string;
          description?: string | null;
          industry?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          name?: string;
          slug?: string;
          description?: string | null;
          industry?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      scenarios: {
        Row: {
          id: string;
          company_id: string;
          slug: string;
          title: string;
          role_title: string;
          team: string;
          summary: string;
          incident: string;
          briefing_headline: string;
          briefing_body: string;
          expectations: string[];
          ground_truth: string;
          is_active: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          company_id: string;
          slug: string;
          title: string;
          role_title: string;
          team: string;
          summary: string;
          incident: string;
          briefing_headline: string;
          briefing_body: string;
          expectations?: string[];
          ground_truth: string;
          is_active?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          company_id?: string;
          slug?: string;
          title?: string;
          role_title?: string;
          team?: string;
          summary?: string;
          incident?: string;
          briefing_headline?: string;
          briefing_body?: string;
          expectations?: string[];
          ground_truth?: string;
          is_active?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "scenarios_company_id_fkey";
            columns: ["company_id"];
            isOneToOne: false;
            referencedRelation: "companies";
            referencedColumns: ["id"];
          },
        ];
      };
      tasks: {
        Row: {
          id: string;
          scenario_id: string;
          title: string;
          description: string;
          instructions: string | null;
          sort_order: number;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          scenario_id: string;
          title: string;
          description: string;
          instructions?: string | null;
          sort_order?: number;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          scenario_id?: string;
          title?: string;
          description?: string;
          instructions?: string | null;
          sort_order?: number;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "tasks_scenario_id_fkey";
            columns: ["scenario_id"];
            isOneToOne: false;
            referencedRelation: "scenarios";
            referencedColumns: ["id"];
          },
        ];
      };
      agents: {
        Row: {
          id: string;
          scenario_id: string;
          slug: string;
          display_name: string;
          title: string;
          agent_kind: AgentKind;
          system_prompt: string;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          scenario_id: string;
          slug: string;
          display_name: string;
          title: string;
          agent_kind: AgentKind;
          system_prompt: string;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          scenario_id?: string;
          slug?: string;
          display_name?: string;
          title?: string;
          agent_kind?: AgentKind;
          system_prompt?: string;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "agents_scenario_id_fkey";
            columns: ["scenario_id"];
            isOneToOne: false;
            referencedRelation: "scenarios";
            referencedColumns: ["id"];
          },
        ];
      };
      artifacts: {
        Row: {
          id: string;
          scenario_id: string;
          kind: ArtifactKind;
          name: string;
          path: string;
          description: string | null;
          content: string;
          metadata: Json;
          sort_order: number;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          scenario_id: string;
          kind: ArtifactKind;
          name: string;
          path: string;
          description?: string | null;
          content: string;
          metadata?: Json;
          sort_order?: number;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          scenario_id?: string;
          kind?: ArtifactKind;
          name?: string;
          path?: string;
          description?: string | null;
          content?: string;
          metadata?: Json;
          sort_order?: number;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "artifacts_scenario_id_fkey";
            columns: ["scenario_id"];
            isOneToOne: false;
            referencedRelation: "scenarios";
            referencedColumns: ["id"];
          },
        ];
      };
      workspaces: {
        Row: {
          id: string;
          user_id: string;
          scenario_id: string;
          task_id: string | null;
          status: WorkspaceStatus;
          started_at: string;
          submitted_at: string | null;
          completed_at: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          scenario_id: string;
          task_id?: string | null;
          status?: WorkspaceStatus;
          started_at?: string;
          submitted_at?: string | null;
          completed_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          scenario_id?: string;
          task_id?: string | null;
          status?: WorkspaceStatus;
          started_at?: string;
          submitted_at?: string | null;
          completed_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "workspaces_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "users";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "workspaces_scenario_id_fkey";
            columns: ["scenario_id"];
            isOneToOne: false;
            referencedRelation: "scenarios";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "workspaces_task_id_fkey";
            columns: ["task_id"];
            isOneToOne: false;
            referencedRelation: "tasks";
            referencedColumns: ["id"];
          },
        ];
      };
      messages: {
        Row: {
          id: string;
          workspace_id: string;
          agent_id: string;
          sender: MessageSender;
          content: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          workspace_id: string;
          agent_id: string;
          sender: MessageSender;
          content: string;
          created_at?: string;
        };
        Update: {
          id?: string;
          workspace_id?: string;
          agent_id?: string;
          sender?: MessageSender;
          content?: string;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "messages_workspace_id_fkey";
            columns: ["workspace_id"];
            isOneToOne: false;
            referencedRelation: "workspaces";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "messages_agent_id_fkey";
            columns: ["agent_id"];
            isOneToOne: false;
            referencedRelation: "agents";
            referencedColumns: ["id"];
          },
        ];
      };
      submissions: {
        Row: {
          id: string;
          workspace_id: string;
          task_id: string;
          summary: string;
          root_cause: string;
          claimed_evidence: string[];
          recommended_actions: string[];
          risk_assessment: string | null;
          problem_statement: string;
          proposed_solution: string;
          validation_plan: string;
          confidence: DecisionConfidence | null;
          status: SubmissionStatus;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          workspace_id: string;
          task_id: string;
          summary?: string;
          root_cause?: string;
          claimed_evidence?: string[];
          recommended_actions?: string[];
          risk_assessment?: string | null;
          problem_statement?: string;
          proposed_solution?: string;
          validation_plan?: string;
          confidence?: DecisionConfidence | null;
          status?: SubmissionStatus;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          workspace_id?: string;
          task_id?: string;
          summary?: string;
          root_cause?: string;
          claimed_evidence?: string[];
          recommended_actions?: string[];
          risk_assessment?: string | null;
          problem_statement?: string;
          proposed_solution?: string;
          validation_plan?: string;
          confidence?: DecisionConfidence | null;
          status?: SubmissionStatus;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "submissions_workspace_id_fkey";
            columns: ["workspace_id"];
            isOneToOne: true;
            referencedRelation: "workspaces";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "submissions_task_id_fkey";
            columns: ["task_id"];
            isOneToOne: false;
            referencedRelation: "tasks";
            referencedColumns: ["id"];
          },
        ];
      };
      activity_events: {
        Row: {
          id: string;
          workspace_id: string;
          user_id: string;
          event_type: ActivityEventType;
          task_id: string | null;
          artifact_id: string | null;
          agent_id: string | null;
          message_id: string | null;
          submission_id: string | null;
          payload: Json;
          created_at: string;
        };
        Insert: {
          id?: string;
          workspace_id: string;
          user_id: string;
          event_type: ActivityEventType;
          task_id?: string | null;
          artifact_id?: string | null;
          agent_id?: string | null;
          message_id?: string | null;
          submission_id?: string | null;
          payload?: Json;
          created_at?: string;
        };
        Update: {
          id?: string;
          workspace_id?: string;
          user_id?: string;
          event_type?: ActivityEventType;
          task_id?: string | null;
          artifact_id?: string | null;
          agent_id?: string | null;
          message_id?: string | null;
          submission_id?: string | null;
          payload?: Json;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "activity_events_workspace_id_fkey";
            columns: ["workspace_id"];
            isOneToOne: false;
            referencedRelation: "workspaces";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "activity_events_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "users";
            referencedColumns: ["id"];
          },
        ];
      };
      evaluations: {
        Row: {
          id: string;
          workspace_id: string;
          submission_id: string;
          model: string;
          overall_summary: string;
          investigation_quality: QualityRating;
          communication_quality: QualityRating;
          decision_quality: QualityRating;
          ai_collaboration_quality: QualityRating;
          recommended_hire_signal: HireSignal;
          strengths: string[];
          gaps: string[];
          report: Json;
          created_at: string;
        };
        Insert: {
          id?: string;
          workspace_id: string;
          submission_id: string;
          model: string;
          overall_summary: string;
          investigation_quality: QualityRating;
          communication_quality: QualityRating;
          decision_quality: QualityRating;
          ai_collaboration_quality: QualityRating;
          recommended_hire_signal: HireSignal;
          strengths?: string[];
          gaps?: string[];
          report?: Json;
          created_at?: string;
        };
        Update: {
          id?: string;
          workspace_id?: string;
          submission_id?: string;
          model?: string;
          overall_summary?: string;
          investigation_quality?: QualityRating;
          communication_quality?: QualityRating;
          decision_quality?: QualityRating;
          ai_collaboration_quality?: QualityRating;
          recommended_hire_signal?: HireSignal;
          strengths?: string[];
          gaps?: string[];
          report?: Json;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "evaluations_workspace_id_fkey";
            columns: ["workspace_id"];
            isOneToOne: true;
            referencedRelation: "workspaces";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "evaluations_submission_id_fkey";
            columns: ["submission_id"];
            isOneToOne: true;
            referencedRelation: "submissions";
            referencedColumns: ["id"];
          },
        ];
      };
      evaluation_evidence: {
        Row: {
          id: string;
          evaluation_id: string;
          activity_event_id: string | null;
          signal: string;
          claim: string;
          confidence: QualityRating;
          sort_order: number;
          created_at: string;
        };
        Insert: {
          id?: string;
          evaluation_id: string;
          activity_event_id?: string | null;
          signal: string;
          claim: string;
          confidence: QualityRating;
          sort_order?: number;
          created_at?: string;
        };
        Update: {
          id?: string;
          evaluation_id?: string;
          activity_event_id?: string | null;
          signal?: string;
          claim?: string;
          confidence?: QualityRating;
          sort_order?: number;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "evaluation_evidence_evaluation_id_fkey";
            columns: ["evaluation_id"];
            isOneToOne: false;
            referencedRelation: "evaluations";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "evaluation_evidence_activity_event_id_fkey";
            columns: ["activity_event_id"];
            isOneToOne: false;
            referencedRelation: "activity_events";
            referencedColumns: ["id"];
          },
        ];
      };
    };
    Views: {
      scenarios_public: {
        Row: {
          id: string;
          company_id: string;
          slug: string;
          title: string;
          role_title: string;
          team: string;
          summary: string;
          incident: string;
          briefing_headline: string;
          briefing_body: string;
          expectations: string[];
          is_active: boolean;
          created_at: string;
          updated_at: string;
        };
        Relationships: [
          {
            foreignKeyName: "scenarios_company_id_fkey";
            columns: ["company_id"];
            isOneToOne: false;
            referencedRelation: "companies";
            referencedColumns: ["id"];
          },
        ];
      };
    };
    Functions: {
      is_workspace_owner: {
        Args: { p_workspace_id: string };
        Returns: boolean;
      };
    };
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
};

export type Tables<T extends keyof Database["public"]["Tables"]> =
  Database["public"]["Tables"][T]["Row"];

export type TablesInsert<T extends keyof Database["public"]["Tables"]> =
  Database["public"]["Tables"][T]["Insert"];

export type TablesUpdate<T extends keyof Database["public"]["Tables"]> =
  Database["public"]["Tables"][T]["Update"];
