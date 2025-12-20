import { createContext, useContext, useState, useEffect, useCallback } from "react";
import { useQuery } from "@tanstack/react-query";
import { queryClient } from "@/lib/queryClient";
import type { Membership, Community } from "@shared/schema";

interface CommunityContextValue {
  selectedCommunityId: string | null;
  setSelectedCommunityId: (id: string | null) => void;
  memberships: Membership[];
  communities: Community[];
  selectedCommunity: Community | null;
  isLoading: boolean;
}

const CommunityContext = createContext<CommunityContextValue | undefined>(undefined);

const STORAGE_KEY = "learned_selected_community";

export function CommunityProvider({ children }: { children: React.ReactNode }) {
  const [selectedCommunityId, setSelectedCommunityIdState] = useState<string | null>(() => {
    if (typeof window !== "undefined") {
      return localStorage.getItem(STORAGE_KEY);
    }
    return null;
  });

  const { data: memberships = [], isLoading: membershipsLoading } = useQuery<Membership[]>({
    queryKey: ["/api/memberships"],
  });

  const { data: communities = [], isLoading: communitiesLoading } = useQuery<Community[]>({
    queryKey: ["/api/communities"],
  });

  useEffect(() => {
    if (!membershipsLoading && memberships.length > 0 && !selectedCommunityId) {
      const savedId = localStorage.getItem(STORAGE_KEY);
      const validSaved = savedId && memberships.some(m => m.communityId === savedId);
      
      if (validSaved) {
        setSelectedCommunityIdState(savedId);
      } else {
        setSelectedCommunityIdState(memberships[0].communityId);
        localStorage.setItem(STORAGE_KEY, memberships[0].communityId);
      }
    }
  }, [memberships, membershipsLoading, selectedCommunityId]);

  const setSelectedCommunityId = useCallback((id: string | null) => {
    setSelectedCommunityIdState(id);
    if (id) {
      localStorage.setItem(STORAGE_KEY, id);
    } else {
      localStorage.removeItem(STORAGE_KEY);
    }
    queryClient.invalidateQueries({ queryKey: ["/api/posts"] });
    queryClient.invalidateQueries({ queryKey: ["/api/courses"] });
    queryClient.invalidateQueries({ queryKey: ["/api/discussions"] });
    queryClient.invalidateQueries({ queryKey: ["/api/members"] });
  }, []);

  const selectedCommunity = communities.find(c => c.id === selectedCommunityId) || null;
  const isLoading = membershipsLoading || communitiesLoading;

  return (
    <CommunityContext.Provider
      value={{
        selectedCommunityId,
        setSelectedCommunityId,
        memberships,
        communities,
        selectedCommunity,
        isLoading,
      }}
    >
      {children}
    </CommunityContext.Provider>
  );
}

export function useCommunity() {
  const context = useContext(CommunityContext);
  if (context === undefined) {
    throw new Error("useCommunity must be used within a CommunityProvider");
  }
  return context;
}
