export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export type Database = {
  openings: {
    Tables: {
      applications: {
        Row: {
          id: string;
          job_id: string;
          user_id: string | null;
          name: string;
          email: string;
          link: string;
          note: string;
          status: 'new' | 'talking' | 'offer' | 'no';
          sent_at: string;
        };
        Insert: {
          id?: string;
          job_id: string;
          user_id?: string | null;
          name: string;
          email: string;
          link?: string;
          note: string;
          status?: 'new' | 'talking' | 'offer' | 'no';
          sent_at?: string;
        };
        Update: {
          id?: string;
          job_id?: string;
          user_id?: string | null;
          name?: string;
          email?: string;
          link?: string;
          note?: string;
          status?: 'new' | 'talking' | 'offer' | 'no';
          sent_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'applications_job_id_fkey';
            columns: ['job_id'];
            isOneToOne: false;
            referencedRelation: 'jobs';
            referencedColumns: ['id'];
          },
        ];
      };
      jobs: {
        Row: {
          id: string;
          slug: string;
          owner_id: string | null;
          company: string;
          title: string;
          title_ar: string | null;
          field: 'build' | 'design' | 'care' | 'kitchen' | 'numbers' | 'outside';
          city: string;
          city_ar: string | null;
          place: 'office' | 'mixed' | 'remote';
          pay_from: number;
          pay_to: number;
          hours: number;
          about: string;
          about_ar: string | null;
          duties: Json;
          posted_on: string;
        };
        Insert: {
          id?: string;
          slug?: string;
          owner_id?: string | null;
          company: string;
          title: string;
          title_ar?: string | null;
          field: 'build' | 'design' | 'care' | 'kitchen' | 'numbers' | 'outside';
          city: string;
          city_ar?: string | null;
          place: 'office' | 'mixed' | 'remote';
          pay_from: number;
          pay_to: number;
          hours: number;
          about: string;
          about_ar?: string | null;
          duties?: Json;
          posted_on?: string;
        };
        Update: {
          id?: string;
          slug?: string;
          owner_id?: string | null;
          company?: string;
          title?: string;
          title_ar?: string | null;
          field?: 'build' | 'design' | 'care' | 'kitchen' | 'numbers' | 'outside';
          city?: string;
          city_ar?: string | null;
          place?: 'office' | 'mixed' | 'remote';
          pay_from?: number;
          pay_to?: number;
          hours?: number;
          about?: string;
          about_ar?: string | null;
          duties?: Json;
          posted_on?: string;
        };
        Relationships: [];
      };
      saved: {
        Row: {
          user_id: string;
          job_id: string;
        };
        Insert: {
          user_id?: string;
          job_id: string;
        };
        Update: {
          user_id?: string;
          job_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'saved_job_id_fkey';
            columns: ['job_id'];
            isOneToOne: false;
            referencedRelation: 'jobs';
            referencedColumns: ['id'];
          },
        ];
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      fill_demo: {
        Args: { language: string };
        Returns: undefined;
      };
      owns_job: {
        Args: { job: string };
        Returns: boolean;
      };
    };
    Enums: Record<never, never>;
    CompositeTypes: Record<never, never>;
  };
};
