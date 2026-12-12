export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export type Database = {
  graphql_public: {
    Tables: {
      [_ in never]: never;
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      graphql: {
        Args: { extensions?: Json; operationName?: string; query?: string; variables?: Json };
        Returns: Json;
      };
    };
    Enums: {
      [_ in never]: never;
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
  public: {
    Tables: {
      admins: {
        Row: {
          created_at: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          user_id: string;
        };
        Update: {
          created_at?: string;
          user_id?: string;
        };
        Relationships: [];
      };
      app_settings: {
        Row: {
          default_hold_hours: number;
          id: boolean;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          default_hold_hours?: number;
          id?: boolean;
          updated_at?: string;
        };
        Update: {
          default_hold_hours?: number;
          id?: boolean;
          updated_at?: string;
        };
        Relationships: [];
      };
      contracts: {
        Row: {
          bags: number;
          created_at: string;
          differential_usc_per_lb: number | null;
          id: string;
          lot_id: string;
          price_aud_per_kg: number | null;
          price_fixed_at: string | null;
          pricing_type: Database["public"]["Enums"]["pricing_type"];
          reservation_id: string | null;
          roaster_id: string;
          signed_on: string | null;
          status: Database["public"]["Enums"]["contract_status"];
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          bags: number;
          created_at?: string;
          differential_usc_per_lb?: number | null;
          id?: string;
          lot_id: string;
          price_aud_per_kg?: number | null;
          price_fixed_at?: string | null;
          pricing_type: Database["public"]["Enums"]["pricing_type"];
          reservation_id?: string | null;
          roaster_id: string;
          signed_on?: string | null;
          status?: Database["public"]["Enums"]["contract_status"];
          updated_at?: string;
        };
        Update: {
          bags?: number;
          created_at?: string;
          differential_usc_per_lb?: number | null;
          id?: string;
          lot_id?: string;
          price_aud_per_kg?: number | null;
          price_fixed_at?: string | null;
          pricing_type?: Database["public"]["Enums"]["pricing_type"];
          reservation_id?: string | null;
          roaster_id?: string;
          signed_on?: string | null;
          status?: Database["public"]["Enums"]["contract_status"];
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "contracts_lot_id_fkey";
            columns: ["lot_id"];
            isOneToOne: false;
            referencedRelation: "lot_catalogue";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "contracts_lot_id_fkey";
            columns: ["lot_id"];
            isOneToOne: false;
            referencedRelation: "lots";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "contracts_lot_id_fkey";
            columns: ["lot_id"];
            isOneToOne: false;
            referencedRelation: "lots_with_stage";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "contracts_reservation_id_fkey";
            columns: ["reservation_id"];
            isOneToOne: true;
            referencedRelation: "reservations";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "contracts_roaster_id_fkey";
            columns: ["roaster_id"];
            isOneToOne: false;
            referencedRelation: "my_coffee_totals";
            referencedColumns: ["roaster_id"];
          },
          {
            foreignKeyName: "contracts_roaster_id_fkey";
            columns: ["roaster_id"];
            isOneToOne: false;
            referencedRelation: "roasters";
            referencedColumns: ["id"];
          },
        ];
      };
      farms: {
        Row: {
          country_code: string;
          created_at: string;
          id: string;
          municipality: string | null;
          name: string;
          notes: string | null;
          producer_type: Database["public"]["Enums"]["producer_type"];
          region: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          country_code?: string;
          created_at?: string;
          id?: string;
          municipality?: string | null;
          name: string;
          notes?: string | null;
          producer_type?: Database["public"]["Enums"]["producer_type"];
          region: string;
          updated_at?: string;
        };
        Update: {
          country_code?: string;
          created_at?: string;
          id?: string;
          municipality?: string | null;
          name?: string;
          notes?: string | null;
          producer_type?: Database["public"]["Enums"]["producer_type"];
          region?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      lots: {
        Row: {
          altitude_masl: number | null;
          bag_weight_kg: number;
          code: string;
          created_at: string;
          differential_usc_per_lb: number | null;
          farm_id: string;
          free_bags: number;
          id: string;
          is_published: boolean;
          milled_on: string | null;
          min_bags: number;
          price_aud_per_kg: number | null;
          process: Database["public"]["Enums"]["coffee_process"];
          purchased_on: string | null;
          region: string;
          sca_score: number | null;
          shipment_id: string | null;
          tasting_notes: string | null;
          total_bags: number;
          updated_at: string;
          variety: string;
        };
        ComputedFields: never;
        Insert: {
          altitude_masl?: number | null;
          bag_weight_kg?: number;
          code: string;
          created_at?: string;
          differential_usc_per_lb?: number | null;
          farm_id: string;
          free_bags: number;
          id?: string;
          is_published?: boolean;
          milled_on?: string | null;
          min_bags?: number;
          price_aud_per_kg?: number | null;
          process: Database["public"]["Enums"]["coffee_process"];
          purchased_on?: string | null;
          region: string;
          sca_score?: number | null;
          shipment_id?: string | null;
          tasting_notes?: string | null;
          total_bags: number;
          updated_at?: string;
          variety: string;
        };
        Update: {
          altitude_masl?: number | null;
          bag_weight_kg?: number;
          code?: string;
          created_at?: string;
          differential_usc_per_lb?: number | null;
          farm_id?: string;
          free_bags?: number;
          id?: string;
          is_published?: boolean;
          milled_on?: string | null;
          min_bags?: number;
          price_aud_per_kg?: number | null;
          process?: Database["public"]["Enums"]["coffee_process"];
          purchased_on?: string | null;
          region?: string;
          sca_score?: number | null;
          shipment_id?: string | null;
          tasting_notes?: string | null;
          total_bags?: number;
          updated_at?: string;
          variety?: string;
        };
        Relationships: [
          {
            foreignKeyName: "lots_farm_id_fkey";
            columns: ["farm_id"];
            isOneToOne: false;
            referencedRelation: "farms";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "lots_shipment_id_fkey";
            columns: ["shipment_id"];
            isOneToOne: false;
            referencedRelation: "shipments";
            referencedColumns: ["id"];
          },
        ];
      };
      price_fix_requests: {
        Row: {
          contract_id: string;
          created_at: string;
          id: string;
          note: string | null;
          requested_by: string | null;
          roaster_id: string;
          status: Database["public"]["Enums"]["price_fix_request_status"];
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          contract_id: string;
          created_at?: string;
          id?: string;
          note?: string | null;
          requested_by?: string | null;
          roaster_id: string;
          status?: Database["public"]["Enums"]["price_fix_request_status"];
          updated_at?: string;
        };
        Update: {
          contract_id?: string;
          created_at?: string;
          id?: string;
          note?: string | null;
          requested_by?: string | null;
          roaster_id?: string;
          status?: Database["public"]["Enums"]["price_fix_request_status"];
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "price_fix_requests_contract_id_fkey";
            columns: ["contract_id"];
            isOneToOne: false;
            referencedRelation: "contracts";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "price_fix_requests_contract_id_fkey";
            columns: ["contract_id"];
            isOneToOne: false;
            referencedRelation: "my_contracts";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "price_fix_requests_roaster_id_fkey";
            columns: ["roaster_id"];
            isOneToOne: false;
            referencedRelation: "my_coffee_totals";
            referencedColumns: ["roaster_id"];
          },
          {
            foreignKeyName: "price_fix_requests_roaster_id_fkey";
            columns: ["roaster_id"];
            isOneToOne: false;
            referencedRelation: "roasters";
            referencedColumns: ["id"];
          },
        ];
      };
      releases: {
        Row: {
          bags: number;
          contract_id: string;
          created_at: string;
          dispatched_on: string | null;
          id: string;
          method: Database["public"]["Enums"]["release_method"];
          note: string | null;
          preferred_on: string;
          requested_by: string | null;
          roaster_id: string;
          status: Database["public"]["Enums"]["release_status"];
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          bags: number;
          contract_id: string;
          created_at?: string;
          dispatched_on?: string | null;
          id?: string;
          method: Database["public"]["Enums"]["release_method"];
          note?: string | null;
          preferred_on: string;
          requested_by?: string | null;
          roaster_id: string;
          status?: Database["public"]["Enums"]["release_status"];
          updated_at?: string;
        };
        Update: {
          bags?: number;
          contract_id?: string;
          created_at?: string;
          dispatched_on?: string | null;
          id?: string;
          method?: Database["public"]["Enums"]["release_method"];
          note?: string | null;
          preferred_on?: string;
          requested_by?: string | null;
          roaster_id?: string;
          status?: Database["public"]["Enums"]["release_status"];
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "releases_contract_id_fkey";
            columns: ["contract_id"];
            isOneToOne: false;
            referencedRelation: "contracts";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "releases_contract_id_fkey";
            columns: ["contract_id"];
            isOneToOne: false;
            referencedRelation: "my_contracts";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "releases_roaster_id_fkey";
            columns: ["roaster_id"];
            isOneToOne: false;
            referencedRelation: "my_coffee_totals";
            referencedColumns: ["roaster_id"];
          },
          {
            foreignKeyName: "releases_roaster_id_fkey";
            columns: ["roaster_id"];
            isOneToOne: false;
            referencedRelation: "roasters";
            referencedColumns: ["id"];
          },
        ];
      };
      reservations: {
        Row: {
          bags: number;
          cancelled_at: string | null;
          confirmed_at: string | null;
          created_at: string;
          differential_usc_per_lb: number | null;
          expires_at: string;
          id: string;
          lot_id: string;
          price_aud_per_kg: number | null;
          pricing_type: Database["public"]["Enums"]["pricing_type"];
          roaster_id: string;
          status: Database["public"]["Enums"]["reservation_status"];
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          bags: number;
          cancelled_at?: string | null;
          confirmed_at?: string | null;
          created_at?: string;
          differential_usc_per_lb?: number | null;
          expires_at: string;
          id?: string;
          lot_id: string;
          price_aud_per_kg?: number | null;
          pricing_type?: Database["public"]["Enums"]["pricing_type"];
          roaster_id: string;
          status?: Database["public"]["Enums"]["reservation_status"];
          updated_at?: string;
        };
        Update: {
          bags?: number;
          cancelled_at?: string | null;
          confirmed_at?: string | null;
          created_at?: string;
          differential_usc_per_lb?: number | null;
          expires_at?: string;
          id?: string;
          lot_id?: string;
          price_aud_per_kg?: number | null;
          pricing_type?: Database["public"]["Enums"]["pricing_type"];
          roaster_id?: string;
          status?: Database["public"]["Enums"]["reservation_status"];
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "reservations_lot_id_fkey";
            columns: ["lot_id"];
            isOneToOne: false;
            referencedRelation: "lot_catalogue";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "reservations_lot_id_fkey";
            columns: ["lot_id"];
            isOneToOne: false;
            referencedRelation: "lots";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "reservations_lot_id_fkey";
            columns: ["lot_id"];
            isOneToOne: false;
            referencedRelation: "lots_with_stage";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "reservations_roaster_id_fkey";
            columns: ["roaster_id"];
            isOneToOne: false;
            referencedRelation: "my_coffee_totals";
            referencedColumns: ["roaster_id"];
          },
          {
            foreignKeyName: "reservations_roaster_id_fkey";
            columns: ["roaster_id"];
            isOneToOne: false;
            referencedRelation: "roasters";
            referencedColumns: ["id"];
          },
        ];
      };
      roaster_members: {
        Row: {
          created_at: string;
          roaster_id: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          roaster_id: string;
          user_id: string;
        };
        Update: {
          created_at?: string;
          roaster_id?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "roaster_members_roaster_id_fkey";
            columns: ["roaster_id"];
            isOneToOne: false;
            referencedRelation: "my_coffee_totals";
            referencedColumns: ["roaster_id"];
          },
          {
            foreignKeyName: "roaster_members_roaster_id_fkey";
            columns: ["roaster_id"];
            isOneToOne: false;
            referencedRelation: "roasters";
            referencedColumns: ["id"];
          },
        ];
      };
      roasters: {
        Row: {
          abn: string | null;
          business_name: string;
          city: string | null;
          contact_email: string;
          contact_name: string | null;
          created_at: string;
          hold_hours: number | null;
          id: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          abn?: string | null;
          business_name: string;
          city?: string | null;
          contact_email: string;
          contact_name?: string | null;
          created_at?: string;
          hold_hours?: number | null;
          id?: string;
          updated_at?: string;
        };
        Update: {
          abn?: string | null;
          business_name?: string;
          city?: string | null;
          contact_email?: string;
          contact_name?: string | null;
          created_at?: string;
          hold_hours?: number | null;
          id?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      sample_requests: {
        Row: {
          created_at: string;
          id: string;
          lot_id: string;
          note: string | null;
          requested_by: string | null;
          roaster_id: string;
          sent_on: string | null;
          status: Database["public"]["Enums"]["sample_request_status"];
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          id?: string;
          lot_id: string;
          note?: string | null;
          requested_by?: string | null;
          roaster_id: string;
          sent_on?: string | null;
          status?: Database["public"]["Enums"]["sample_request_status"];
          updated_at?: string;
        };
        Update: {
          created_at?: string;
          id?: string;
          lot_id?: string;
          note?: string | null;
          requested_by?: string | null;
          roaster_id?: string;
          sent_on?: string | null;
          status?: Database["public"]["Enums"]["sample_request_status"];
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "sample_requests_lot_id_fkey";
            columns: ["lot_id"];
            isOneToOne: false;
            referencedRelation: "lot_catalogue";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "sample_requests_lot_id_fkey";
            columns: ["lot_id"];
            isOneToOne: false;
            referencedRelation: "lots";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "sample_requests_lot_id_fkey";
            columns: ["lot_id"];
            isOneToOne: false;
            referencedRelation: "lots_with_stage";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "sample_requests_roaster_id_fkey";
            columns: ["roaster_id"];
            isOneToOne: false;
            referencedRelation: "my_coffee_totals";
            referencedColumns: ["roaster_id"];
          },
          {
            foreignKeyName: "sample_requests_roaster_id_fkey";
            columns: ["roaster_id"];
            isOneToOne: false;
            referencedRelation: "roasters";
            referencedColumns: ["id"];
          },
        ];
      };
      shipments: {
        Row: {
          arrived_on: string | null;
          capacity_bags: number;
          container_size_ft: number;
          created_at: string;
          departed_on: string | null;
          destination_warehouse_id: string;
          dry_mill: string | null;
          eta_on: string | null;
          export_month: string;
          id: string;
          origin_port: string;
          reference: string;
          status: Database["public"]["Enums"]["shipment_status"];
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          arrived_on?: string | null;
          capacity_bags: number;
          container_size_ft?: number;
          created_at?: string;
          departed_on?: string | null;
          destination_warehouse_id: string;
          dry_mill?: string | null;
          eta_on?: string | null;
          export_month: string;
          id?: string;
          origin_port?: string;
          reference: string;
          status?: Database["public"]["Enums"]["shipment_status"];
          updated_at?: string;
        };
        Update: {
          arrived_on?: string | null;
          capacity_bags?: number;
          container_size_ft?: number;
          created_at?: string;
          departed_on?: string | null;
          destination_warehouse_id?: string;
          dry_mill?: string | null;
          eta_on?: string | null;
          export_month?: string;
          id?: string;
          origin_port?: string;
          reference?: string;
          status?: Database["public"]["Enums"]["shipment_status"];
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "shipments_destination_warehouse_id_fkey";
            columns: ["destination_warehouse_id"];
            isOneToOne: false;
            referencedRelation: "warehouses";
            referencedColumns: ["id"];
          },
        ];
      };
      warehouses: {
        Row: {
          city: string;
          country_code: string;
          created_at: string;
          id: string;
          is_active: boolean;
          name: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          city: string;
          country_code?: string;
          created_at?: string;
          id?: string;
          is_active?: boolean;
          name: string;
          updated_at?: string;
        };
        Update: {
          city?: string;
          country_code?: string;
          created_at?: string;
          id?: string;
          is_active?: boolean;
          name?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
    };
    Views: {
      lot_catalogue: {
        Row: {
          altitude_masl: number | null;
          arrived_on: string | null;
          bag_weight_kg: number;
          code: string;
          country_code: string;
          departed_on: string | null;
          differential_usc_per_lb: number | null;
          eta_on: string | null;
          export_month: string | null;
          farm_name: string;
          free_bags: number;
          id: string;
          milled_on: string | null;
          min_bags: number;
          origin_port: string | null;
          price_aud_per_kg: number | null;
          process: Database["public"]["Enums"]["coffee_process"];
          producer_type: Database["public"]["Enums"]["producer_type"];
          purchased_on: string | null;
          region: string;
          reserved_bags: number | null;
          sca_score: number | null;
          stage: Database["public"]["Enums"]["lot_stage"] | null;
          tasting_notes: string | null;
          total_bags: number;
          variety: string;
          warehouse_city: string | null;
          warehouse_name: string | null;
        };
        ComputedFields: never;
        Relationships: [];
      };
      lots_with_stage: {
        Row: {
          altitude_masl: number | null;
          arrived_on: string | null;
          bag_weight_kg: number;
          code: string;
          created_at: string;
          departed_on: string | null;
          destination_warehouse_id: string | null;
          differential_usc_per_lb: number | null;
          eta_on: string | null;
          farm_id: string;
          free_bags: number;
          id: string;
          is_published: boolean;
          milled_on: string | null;
          min_bags: number;
          price_aud_per_kg: number | null;
          process: Database["public"]["Enums"]["coffee_process"];
          purchased_on: string | null;
          region: string;
          sca_score: number | null;
          shipment_id: string | null;
          stage: Database["public"]["Enums"]["lot_stage"] | null;
          tasting_notes: string | null;
          total_bags: number;
          updated_at: string;
          variety: string;
        };
        ComputedFields: never;
        Relationships: [
          {
            foreignKeyName: "lots_farm_id_fkey";
            columns: ["farm_id"];
            isOneToOne: false;
            referencedRelation: "farms";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "lots_shipment_id_fkey";
            columns: ["shipment_id"];
            isOneToOne: false;
            referencedRelation: "shipments";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "shipments_destination_warehouse_id_fkey";
            columns: ["destination_warehouse_id"];
            isOneToOne: false;
            referencedRelation: "warehouses";
            referencedColumns: ["id"];
          },
        ];
      };
      my_coffee_totals: {
        Row: {
          delivered: number | null;
          in_store: number | null;
          in_transit: number | null;
          on_hold: number | null;
          roaster_id: string;
        };
        ComputedFields: never;
        Relationships: [];
      };
      my_contracts: {
        Row: {
          arrived_on: string | null;
          bags: number;
          bags_left: number | null;
          delivered_bags: number | null;
          differential_usc_per_lb: number | null;
          eta_on: string | null;
          export_month: string | null;
          fix_requested: boolean | null;
          id: string;
          lot_code: string;
          lot_id: string;
          price_aud_per_kg: number | null;
          price_fixed_at: string | null;
          pricing_type: Database["public"]["Enums"]["pricing_type"];
          process: Database["public"]["Enums"]["coffee_process"];
          region: string;
          releasing_bags: number | null;
          roaster_id: string;
          signed_on: string | null;
          stage: Database["public"]["Enums"]["lot_stage"] | null;
          status: Database["public"]["Enums"]["contract_status"];
          variety: string;
        };
        ComputedFields: never;
        Relationships: [
          {
            foreignKeyName: "contracts_lot_id_fkey";
            columns: ["lot_id"];
            isOneToOne: false;
            referencedRelation: "lot_catalogue";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "contracts_lot_id_fkey";
            columns: ["lot_id"];
            isOneToOne: false;
            referencedRelation: "lots";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "contracts_lot_id_fkey";
            columns: ["lot_id"];
            isOneToOne: false;
            referencedRelation: "lots_with_stage";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "contracts_roaster_id_fkey";
            columns: ["roaster_id"];
            isOneToOne: false;
            referencedRelation: "my_coffee_totals";
            referencedColumns: ["roaster_id"];
          },
          {
            foreignKeyName: "contracts_roaster_id_fkey";
            columns: ["roaster_id"];
            isOneToOne: false;
            referencedRelation: "roasters";
            referencedColumns: ["id"];
          },
        ];
      };
    };
    Functions: {
      advance_shipment: {
        Args: { p_eta?: string; p_on: string; p_shipment_id: string };
        Returns: {
          arrived_on: string | null;
          capacity_bags: number;
          container_size_ft: number;
          created_at: string;
          departed_on: string | null;
          destination_warehouse_id: string;
          dry_mill: string | null;
          eta_on: string | null;
          export_month: string;
          id: string;
          origin_port: string;
          reference: string;
          status: Database["public"]["Enums"]["shipment_status"];
          updated_at: string;
        };
        SetofOptions: {
          from: "*";
          to: "shipments";
          isOneToOne: true;
          isSetofReturn: false;
        };
      };
      cancel_release: {
        Args: { p_release_id: string };
        Returns: {
          bags: number;
          contract_id: string;
          created_at: string;
          dispatched_on: string | null;
          id: string;
          method: Database["public"]["Enums"]["release_method"];
          note: string | null;
          preferred_on: string;
          requested_by: string | null;
          roaster_id: string;
          status: Database["public"]["Enums"]["release_status"];
          updated_at: string;
        };
        SetofOptions: {
          from: "*";
          to: "releases";
          isOneToOne: true;
          isSetofReturn: false;
        };
      };
      cancel_reservation: {
        Args: { p_reservation_id: string };
        Returns: {
          bags: number;
          cancelled_at: string | null;
          confirmed_at: string | null;
          created_at: string;
          differential_usc_per_lb: number | null;
          expires_at: string;
          id: string;
          lot_id: string;
          price_aud_per_kg: number | null;
          pricing_type: Database["public"]["Enums"]["pricing_type"];
          roaster_id: string;
          status: Database["public"]["Enums"]["reservation_status"];
          updated_at: string;
        };
        SetofOptions: {
          from: "*";
          to: "reservations";
          isOneToOne: true;
          isSetofReturn: false;
        };
      };
      check_shipment_capacity: { Args: { p_shipment_id: string }; Returns: undefined };
      confirm_reservation: {
        Args: { p_reservation_id: string };
        Returns: {
          bags: number;
          created_at: string;
          differential_usc_per_lb: number | null;
          id: string;
          lot_id: string;
          price_aud_per_kg: number | null;
          price_fixed_at: string | null;
          pricing_type: Database["public"]["Enums"]["pricing_type"];
          reservation_id: string | null;
          roaster_id: string;
          signed_on: string | null;
          status: Database["public"]["Enums"]["contract_status"];
          updated_at: string;
        };
        SetofOptions: {
          from: "*";
          to: "contracts";
          isOneToOne: true;
          isSetofReturn: false;
        };
      };
      current_roaster_id: { Args: Record<PropertyKey, never>; Returns: string };
      dispatch_release: {
        Args: { p_on?: string; p_release_id: string };
        Returns: {
          bags: number;
          contract_id: string;
          created_at: string;
          dispatched_on: string | null;
          id: string;
          method: Database["public"]["Enums"]["release_method"];
          note: string | null;
          preferred_on: string;
          requested_by: string | null;
          roaster_id: string;
          status: Database["public"]["Enums"]["release_status"];
          updated_at: string;
        };
        SetofOptions: {
          from: "*";
          to: "releases";
          isOneToOne: true;
          isSetofReturn: false;
        };
      };
      expire_holds: { Args: Record<PropertyKey, never>; Returns: number };
      fix_contract_price: {
        Args: { p_contract_id: string; p_price_aud_per_kg: number };
        Returns: {
          bags: number;
          created_at: string;
          differential_usc_per_lb: number | null;
          id: string;
          lot_id: string;
          price_aud_per_kg: number | null;
          price_fixed_at: string | null;
          pricing_type: Database["public"]["Enums"]["pricing_type"];
          reservation_id: string | null;
          roaster_id: string;
          signed_on: string | null;
          status: Database["public"]["Enums"]["contract_status"];
          updated_at: string;
        };
        SetofOptions: {
          from: "*";
          to: "contracts";
          isOneToOne: true;
          isSetofReturn: false;
        };
      };
      hold_hours_for: { Args: { p_roaster_id: string }; Returns: number };
      is_admin: { Args: Record<PropertyKey, never>; Returns: boolean };
      lock_own_contract: {
        Args: { p_contract_id: string };
        Returns: {
          bags: number;
          created_at: string;
          differential_usc_per_lb: number | null;
          id: string;
          lot_id: string;
          price_aud_per_kg: number | null;
          price_fixed_at: string | null;
          pricing_type: Database["public"]["Enums"]["pricing_type"];
          reservation_id: string | null;
          roaster_id: string;
          signed_on: string | null;
          status: Database["public"]["Enums"]["contract_status"];
          updated_at: string;
        };
        SetofOptions: {
          from: "*";
          to: "contracts";
          isOneToOne: true;
          isSetofReturn: false;
        };
      };
      request_price_fix: {
        Args: { p_contract_id: string; p_note?: string };
        Returns: {
          contract_id: string;
          created_at: string;
          id: string;
          note: string | null;
          requested_by: string | null;
          roaster_id: string;
          status: Database["public"]["Enums"]["price_fix_request_status"];
          updated_at: string;
        };
        SetofOptions: {
          from: "*";
          to: "price_fix_requests";
          isOneToOne: true;
          isSetofReturn: false;
        };
      };
      request_release: {
        Args: {
          p_bags: number;
          p_contract_id: string;
          p_method: Database["public"]["Enums"]["release_method"];
          p_note?: string;
          p_preferred_on: string;
        };
        Returns: {
          bags: number;
          contract_id: string;
          created_at: string;
          dispatched_on: string | null;
          id: string;
          method: Database["public"]["Enums"]["release_method"];
          note: string | null;
          preferred_on: string;
          requested_by: string | null;
          roaster_id: string;
          status: Database["public"]["Enums"]["release_status"];
          updated_at: string;
        };
        SetofOptions: {
          from: "*";
          to: "releases";
          isOneToOne: true;
          isSetofReturn: false;
        };
      };
      request_sample: {
        Args: { p_lot_id: string; p_note?: string };
        Returns: {
          created_at: string;
          id: string;
          lot_id: string;
          note: string | null;
          requested_by: string | null;
          roaster_id: string;
          sent_on: string | null;
          status: Database["public"]["Enums"]["sample_request_status"];
          updated_at: string;
        };
        SetofOptions: {
          from: "*";
          to: "sample_requests";
          isOneToOne: true;
          isSetofReturn: false;
        };
      };
      reserve_bags: {
        Args: {
          p_bags: number;
          p_lot_id: string;
          p_pricing_type?: Database["public"]["Enums"]["pricing_type"];
          p_roaster_id?: string;
        };
        Returns: {
          bags: number;
          cancelled_at: string | null;
          confirmed_at: string | null;
          created_at: string;
          differential_usc_per_lb: number | null;
          expires_at: string;
          id: string;
          lot_id: string;
          price_aud_per_kg: number | null;
          pricing_type: Database["public"]["Enums"]["pricing_type"];
          roaster_id: string;
          status: Database["public"]["Enums"]["reservation_status"];
          updated_at: string;
        };
        SetofOptions: {
          from: "*";
          to: "reservations";
          isOneToOne: true;
          isSetofReturn: false;
        };
      };
    };
    Enums: {
      coffee_process: "washed" | "honey" | "natural" | "anaerobic" | "other";
      contract_status: "active" | "completed" | "cancelled";
      lot_stage: "at_origin" | "on_the_water" | "in_store";
      price_fix_request_status: "open" | "done" | "cancelled";
      pricing_type: "fixed" | "differential";
      producer_type: "farm" | "cooperative";
      release_method: "pickup" | "delivery";
      release_status: "requested" | "dispatched" | "cancelled";
      reservation_status: "held" | "confirmed" | "cancelled" | "expired";
      sample_request_status: "open" | "sent" | "cancelled";
      shipment_status: "filling" | "on_the_water" | "arrived";
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
};

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">;

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">];

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R;
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] & DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R;
      }
      ? R
      : never
    : never;

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    keyof DefaultSchema["Tables"] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I;
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I;
      }
      ? I
      : never
    : never;

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    keyof DefaultSchema["Tables"] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U;
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U;
      }
      ? U
      : never
    : never;

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    keyof DefaultSchema["Enums"] | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never;

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    keyof DefaultSchema["CompositeTypes"] | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never;

export const Constants = {
  graphql_public: {
    Enums: {},
  },
  public: {
    Enums: {
      coffee_process: ["washed", "honey", "natural", "anaerobic", "other"],
      contract_status: ["active", "completed", "cancelled"],
      lot_stage: ["at_origin", "on_the_water", "in_store"],
      price_fix_request_status: ["open", "done", "cancelled"],
      pricing_type: ["fixed", "differential"],
      producer_type: ["farm", "cooperative"],
      release_method: ["pickup", "delivery"],
      release_status: ["requested", "dispatched", "cancelled"],
      reservation_status: ["held", "confirmed", "cancelled", "expired"],
      sample_request_status: ["open", "sent", "cancelled"],
      shipment_status: ["filling", "on_the_water", "arrived"],
    },
  },
} as const;
