import { createContext, useContext, useState, useEffect, useCallback, useRef } from "react";
import { useQuery } from "@tanstack/react-query";
import { useLocation } from "wouter";
import { queryClient } from "@/lib/queryClient";
import type { Membership, Community } from "@shared/schema";

export type CommunityTab = "feed" | "classroom" | "my-classes" | "calendar" | "ranks" | "about";

interface CommunityContextValue {
  selectedCommunityId: string | null;
  setSelectedCommunityId: (id: string | null) => void;
  memberships: Membership[];
  communities: Community[];
  selectedCommunity: Community | null;
  isLoading: boolean;
  activeTab: CommunityTab;
  setActiveTab: (tab: CommunityTab) => void;
  navigateToCommunityTab: (communityId: string, tab: CommunityTab) => void;
  clearCommunitySelection: () => void;
}

const CommunityContext = createContext<CommunityContextValue | undefined>(undefined);

const STORAGE_KEY = "learned_selected_community";
const ALL_COMMUNITIES = "all";

export function CommunityProvider({ children }: { children: React.ReactNode }) {
  const [, setLocation] = useLocation();
  const [selectedCommunityId, setSelectedCommunityIdState] = useState<string | null>(() => {
    if (typeof window !== "undefined") {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved === ALL_COMMUNITIES) return null;
      return saved;
    }
    return null;
  });
  const [activeTab, setActiveTab] = useState<CommunityTab>("feed");
  
  const hasInitialized = useRef(false);

  const { data: memberships = [], isLoading: membershipsLoading } = useQuery<Membership[]>({
    queryKey: ["/api/memberships"],
  });

  const { data: communities = [], isLoading: communitiesLoading } = useQuery<Community[]>({
    queryKey: ["/api/communities"],
  });

  useEffect(() => {
    if (!membershipsLoading && memberships.length > 0 && !hasInitialized.current) {
      hasInitialized.current = true;
      const savedId = localStorage.getItem(STORAGE_KEY);
      
      if (savedId === ALL_COMMUNITIES) {
        setSelectedCommunityIdState(null);
      } else if (savedId && memberships.some(m => m.communityId === savedId)) {
        setSelectedCommunityIdState(savedId);
      }
    }
  }, [memberships, membershipsLoading]);

  const setSelectedCommunityId = useCallback((id: string | null) => {
    setSelectedCommunityIdState(id);
    if (id) {
      localStorage.setItem(STORAGE_KEY, id);
    } else {
      localStorage.setItem(STORAGE_KEY, ALL_COMMUNITIES);
    }
    setActiveTab("feed");
    queryClient.invalidateQueries({ queryKey: ["/api/posts"] });
    queryClient.invalidateQueries({ queryKey: ["/api/classes"] });
    queryClient.invalidateQueries({ queryKey: ["/api/discussions"] });
    queryClient.invalidateQueries({ queryKey: ["/api/members"] });
  }, []);

  const navigateToCommunityTab = useCallback((communityId: string, tab: CommunityTab) => {
    setSelectedCommunityIdState(communityId);
    localStorage.setItem(STORAGE_KEY, communityId);
    setActiveTab(tab);
    setLocation(`/community/${communityId}?tab=${tab}`);
  }, [setLocation]);

  const clearCommunitySelection = useCallback(() => {
    setSelectedCommunityIdState(null);
    localStorage.setItem(STORAGE_KEY, ALL_COMMUNITIES);
    setActiveTab("feed");
    setLocation("/");
  }, [setLocation]);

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
        activeTab,
        setActiveTab,
        navigateToCommunityTab,
        clearCommunitySelection,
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
