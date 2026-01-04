import type { Express } from "express";
import { authStorage, organizationStorage } from "./storage";
import { isAuthenticated } from "./replitAuth";

// Register auth-specific routes
export function registerAuthRoutes(app: Express): void {
  // Get current authenticated user
  app.get("/api/auth/user", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const user = await authStorage.getUser(userId);
      res.json(user);
    } catch (error) {
      console.error("Error fetching user:", error);
      res.status(500).json({ message: "Failed to fetch user" });
    }
  });

  // Check if an organization exists for a domain
  app.get("/api/auth/organizations/check", async (req, res) => {
    try {
      const domain = req.query.domain as string;
      if (!domain) {
        return res.status(400).json({ error: "Domain is required" });
      }
      const org = await organizationStorage.getOrganizationByDomain(domain);
      res.json({ exists: !!org, organization: org || null });
    } catch (error) {
      console.error("Error checking organization:", error);
      res.status(500).json({ error: "Failed to check organization" });
    }
  });

  // Get organization by domain
  app.get("/api/auth/organizations/domain/:domain", async (req, res) => {
    try {
      const org = await organizationStorage.getOrganizationByDomain(req.params.domain);
      if (!org) {
        return res.status(404).json({ error: "Organization not found" });
      }
      res.json(org);
    } catch (error) {
      console.error("Error fetching organization:", error);
      res.status(500).json({ error: "Failed to fetch organization" });
    }
  });

  // Update user account type and organization (protected)
  app.patch("/api/auth/user/account-type", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const { accountType, organizationId } = req.body;
      
      if (!accountType || !["individual", "organization"].includes(accountType)) {
        return res.status(400).json({ error: "Invalid account type" });
      }

      const user = await authStorage.upsertUser({
        id: userId,
        accountType,
        organizationId: organizationId || null,
      });
      
      res.json(user);
    } catch (error) {
      console.error("Error updating account type:", error);
      res.status(500).json({ error: "Failed to update account type" });
    }
  });
}
