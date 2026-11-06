export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.18"
  }
  public: {
    Tables: {
      announcements: {
        Row: {
          body: string
          created_at: string
          created_by: string | null
          id: string
          title: string
        }
        Insert: {
          body?: string
          created_at?: string
          created_by?: string | null
          id?: string
          title: string
        }
        Update: {
          body?: string
          created_at?: string
          created_by?: string | null
          id?: string
          title?: string
        }
        Relationships: []
      }
      attendance_punches: {
        Row: {
          biometric_id: string
          created_at: string
          device_serial: string
          id: string
          punch_time: string
          raw: Json
        }
        Insert: {
          biometric_id: string
          created_at?: string
          device_serial: string
          id?: string
          punch_time: string
          raw?: Json
        }
        Update: {
          biometric_id?: string
          created_at?: string
          device_serial?: string
          id?: string
          punch_time?: string
          raw?: Json
        }
        Relationships: []
      }
      attendance_records: {
        Row: {
          biometric_conflict: boolean
          employee_id: string
          id: string
          in_time: string | null
          is_late: boolean
          out_time: string | null
          regularization_reason: string | null
          regularized: boolean
          source: string
          status: string
          work_date: string
        }
        Insert: {
          biometric_conflict?: boolean
          employee_id: string
          id?: string
          in_time?: string | null
          is_late?: boolean
          out_time?: string | null
          regularization_reason?: string | null
          regularized?: boolean
          source?: string
          status?: string
          work_date: string
        }
        Update: {
          biometric_conflict?: boolean
          employee_id?: string
          id?: string
          in_time?: string | null
          is_late?: boolean
          out_time?: string | null
          regularization_reason?: string | null
          regularized?: boolean
          source?: string
          status?: string
          work_date?: string
        }
        Relationships: [
          {
            foreignKeyName: "attendance_records_employee_id_fkey"
            columns: ["employee_id"]
            isOneToOne: false
            referencedRelation: "employees"
            referencedColumns: ["id"]
          },
        ]
      }
      audit_logs: {
        Row: {
          action: string
          actor_id: string | null
          created_at: string
          entity: string
          entity_id: string | null
          id: string
          metadata: Json
        }
        Insert: {
          action: string
          actor_id?: string | null
          created_at?: string
          entity: string
          entity_id?: string | null
          id?: string
          metadata?: Json
        }
        Update: {
          action?: string
          actor_id?: string | null
          created_at?: string
          entity?: string
          entity_id?: string | null
          id?: string
          metadata?: Json
        }
        Relationships: []
      }
      company_settings: {
        Row: {
          company_name: string
          id: number
          logo_data: string | null
          timezone: string
          work_end: string
          work_start: string
        }
        Insert: {
          company_name?: string
          id?: number
          logo_data?: string | null
          timezone?: string
          work_end?: string
          work_start?: string
        }
        Update: {
          company_name?: string
          id?: number
          logo_data?: string | null
          timezone?: string
          work_end?: string
          work_start?: string
        }
        Relationships: []
      }
      employees: {
        Row: {
          biometric_id: string | null
          created_at: string
          department: string
          designation: string
          email: string
          employee_code: string
          full_name: string
          gender: string | null
          id: string
          joining_date: string
          location: string
          manager_id: string | null
          menstrual_leave_eligible: boolean
          photo_data: string | null
          status: string
          user_id: string | null
        }
        Insert: {
          biometric_id?: string | null
          created_at?: string
          department?: string
          designation?: string
          email: string
          employee_code: string
          full_name: string
          gender?: string | null
          id?: string
          joining_date?: string
          location?: string
          manager_id?: string | null
          menstrual_leave_eligible?: boolean
          photo_data?: string | null
          status?: string
          user_id?: string | null
        }
        Update: {
          biometric_id?: string | null
          created_at?: string
          department?: string
          designation?: string
          email?: string
          employee_code?: string
          full_name?: string
          gender?: string | null
          id?: string
          joining_date?: string
          location?: string
          manager_id?: string | null
          menstrual_leave_eligible?: boolean
          photo_data?: string | null
          status?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "employees_manager_id_fkey"
            columns: ["manager_id"]
            isOneToOne: false
            referencedRelation: "employees"
            referencedColumns: ["id"]
          },
        ]
      }
      holidays: {
        Row: {
          holiday_date: string
          id: string
          name: string
        }
        Insert: {
          holiday_date: string
          id?: string
          name: string
        }
        Update: {
          holiday_date?: string
          id?: string
          name?: string
        }
        Relationships: []
      }
      hr_items: {
        Row: {
          created_at: string
          data: Json
          employee_id: string | null
          id: string
          kind: string
          status: string | null
          updated_at: string
          user_id: string | null
        }
        Insert: {
          created_at?: string
          data?: Json
          employee_id?: string | null
          id?: string
          kind: string
          status?: string | null
          updated_at?: string
          user_id?: string | null
        }
        Update: {
          created_at?: string
          data?: Json
          employee_id?: string | null
          id?: string
          kind?: string
          status?: string | null
          updated_at?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "hr_items_employee_id_fkey"
            columns: ["employee_id"]
            isOneToOne: false
            referencedRelation: "employees"
            referencedColumns: ["id"]
          },
        ]
      }
      hr_requests: {
        Row: {
          created_at: string
          details: string
          employee_id: string
          id: string
          request_type: string
          resolution_comment: string | null
          status: string
          subject: string
        }
        Insert: {
          created_at?: string
          details?: string
          employee_id: string
          id?: string
          request_type: string
          resolution_comment?: string | null
          status?: string
          subject: string
        }
        Update: {
          created_at?: string
          details?: string
          employee_id?: string
          id?: string
          request_type?: string
          resolution_comment?: string | null
          status?: string
          subject?: string
        }
        Relationships: [
          {
            foreignKeyName: "hr_requests_employee_id_fkey"
            columns: ["employee_id"]
            isOneToOne: false
            referencedRelation: "employees"
            referencedColumns: ["id"]
          },
        ]
      }
      leave_requests: {
        Row: {
          approver_comment: string | null
          created_at: string
          days: number
          decided_by: string | null
          employee_id: string
          from_date: string
          gap_override_reason: string | null
          id: string
          leave_type_id: string
          overridden_by: string | null
          reason: string
          status: string
          to_date: string
        }
        Insert: {
          approver_comment?: string | null
          created_at?: string
          days: number
          decided_by?: string | null
          employee_id: string
          from_date: string
          gap_override_reason?: string | null
          id?: string
          leave_type_id: string
          overridden_by?: string | null
          reason?: string
          status?: string
          to_date: string
        }
        Update: {
          approver_comment?: string | null
          created_at?: string
          days?: number
          decided_by?: string | null
          employee_id?: string
          from_date?: string
          gap_override_reason?: string | null
          id?: string
          leave_type_id?: string
          overridden_by?: string | null
          reason?: string
          status?: string
          to_date?: string
        }
        Relationships: [
          {
            foreignKeyName: "leave_requests_employee_id_fkey"
            columns: ["employee_id"]
            isOneToOne: false
            referencedRelation: "employees"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "leave_requests_leave_type_id_fkey"
            columns: ["leave_type_id"]
            isOneToOne: false
            referencedRelation: "leave_types"
            referencedColumns: ["id"]
          },
        ]
      }
      leave_types: {
        Row: {
          annual_quota: number
          id: string
          name: string
        }
        Insert: {
          annual_quota?: number
          id?: string
          name: string
        }
        Update: {
          annual_quota?: number
          id?: string
          name?: string
        }
        Relationships: []
      }
      login_attempts: {
        Row: {
          attempts: number
          email: string
          locked_until: string | null
        }
        Insert: {
          attempts?: number
          email: string
          locked_until?: string | null
        }
        Update: {
          attempts?: number
          email?: string
          locked_until?: string | null
        }
        Relationships: []
      }
      payroll_runs: {
        Row: {
          created_at: string
          id: string
          run_by: string | null
          run_month: number
          run_year: number
          status: string
        }
        Insert: {
          created_at?: string
          id?: string
          run_by?: string | null
          run_month: number
          run_year: number
          status?: string
        }
        Update: {
          created_at?: string
          id?: string
          run_by?: string | null
          run_month?: number
          run_year?: number
          status?: string
        }
        Relationships: []
      }
      payslips: {
        Row: {
          deductions: number
          employee_id: string
          gross: number
          id: string
          net: number
          payroll_run_id: string
          pdf_path: string | null
        }
        Insert: {
          deductions?: number
          employee_id: string
          gross?: number
          id?: string
          net?: number
          payroll_run_id: string
          pdf_path?: string | null
        }
        Update: {
          deductions?: number
          employee_id?: string
          gross?: number
          id?: string
          net?: number
          payroll_run_id?: string
          pdf_path?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "payslips_employee_id_fkey"
            columns: ["employee_id"]
            isOneToOne: false
            referencedRelation: "employees"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payslips_payroll_run_id_fkey"
            columns: ["payroll_run_id"]
            isOneToOne: false
            referencedRelation: "payroll_runs"
            referencedColumns: ["id"]
          },
        ]
      }
      policy_documents: {
        Row: {
          created_at: string
          file_path: string
          id: string
          title: string
          uploaded_by: string | null
        }
        Insert: {
          created_at?: string
          file_path: string
          id?: string
          title: string
          uploaded_by?: string | null
        }
        Update: {
          created_at?: string
          file_path?: string
          id?: string
          title?: string
          uploaded_by?: string | null
        }
        Relationships: []
      }
      profiles: {
        Row: {
          created_at: string
          full_name: string
          id: string
          phone: string | null
        }
        Insert: {
          created_at?: string
          full_name?: string
          id: string
          phone?: string | null
        }
        Update: {
          created_at?: string
          full_name?: string
          id?: string
          phone?: string | null
        }
        Relationships: []
      }
      salary_structures: {
        Row: {
          allowances: number
          basic: number
          deductions: number
          effective_from: string
          employee_id: string
          hra: number
          id: string
        }
        Insert: {
          allowances?: number
          basic?: number
          deductions?: number
          effective_from?: string
          employee_id: string
          hra?: number
          id?: string
        }
        Update: {
          allowances?: number
          basic?: number
          deductions?: number
          effective_from?: string
          employee_id?: string
          hra?: number
          id?: string
        }
        Relationships: [
          {
            foreignKeyName: "salary_structures_employee_id_fkey"
            columns: ["employee_id"]
            isOneToOne: false
            referencedRelation: "employees"
            referencedColumns: ["id"]
          },
        ]
      }
      user_roles: {
        Row: {
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Insert: {
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      get_company_logo: { Args: never; Returns: string }
      get_employee_photos: {
        Args: never
        Returns: {
          email: string
          photo_data: string
        }[]
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      is_admin_staff: { Args: { _user_id: string }; Returns: boolean }
      is_hr_or_super: { Args: { _user_id: string }; Returns: boolean }
      is_menstrual_type: { Args: { _type_id: string }; Returns: boolean }
      is_org_member: { Args: { _user_id: string }; Returns: boolean }
      log_audit: {
        Args: {
          _action: string
          _entity: string
          _entity_id?: string
          _metadata?: Json
        }
        Returns: undefined
      }
      menstrual_leave_usage: {
        Args: { _year: number }
        Returns: {
          employee_code: string
          employee_id: string
          full_name: string
          leave_date: string
          overridden: boolean
          status: string
        }[]
      }
      set_my_photo: { Args: { _photo: string }; Returns: undefined }
    }
    Enums: {
      app_role:
        | "super_admin"
        | "hr_admin"
        | "payroll_admin"
        | "manager"
        | "employee"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      app_role: [
        "super_admin",
        "hr_admin",
        "payroll_admin",
        "manager",
        "employee",
      ],
    },
  },
} as const
