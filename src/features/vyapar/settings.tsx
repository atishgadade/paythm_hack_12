import { useEffect, useState } from "react";
import { Save, Store, RotateCcw, LogOut, Pencil, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { useBusiness } from "@/context/BusinessContext";
import { useT } from "@/hooks/use-translation";
import { Heading, Notice, Modal } from "./ui";

const businessTypes = [
  "Retail / Kirana",
  "Wholesale / Trader",
  "Service Business",
  "Restaurant / Food",
  "Other",
];

export function Settings() {
  const { session, merchant, preferences, updateMerchantProfile, clearMerchantData, signOut } =
    useBusiness();
  const tr = useT();

  const meta = (session?.user?.user_metadata ?? {}) as Record<string, unknown>;
  const currentOwner =
    merchant?.owner_name.trim() ||
    (typeof meta["owner_name"] === "string" ? meta["owner_name"].trim() : "") ||
    session?.user?.email?.split("@")[0] ||
    "Merchant";
  const currentBusiness =
    merchant?.business_name.trim() ||
    (typeof meta["business_name"] === "string" ? meta["business_name"].trim() : "") ||
    `${currentOwner}'s Business`;
  const currentContact =
    merchant?.contact_identifier.trim() ||
    (typeof meta["contact_identifier"] === "string" ? meta["contact_identifier"].trim() : "") ||
    session?.user?.email ||
    "";
  const currentType =
    merchant?.business_type.trim() ||
    (typeof meta["business_type"] === "string" ? meta["business_type"].trim() : "") ||
    "Retail / Kirana";
  const currentGstin =
    merchant?.gstin?.trim() ||
    (typeof meta["gstin"] === "string" ? meta["gstin"].trim().toUpperCase() : "") ||
    "";

  const [editing, setEditing] = useState(false);
  const [ownerName, setOwnerName] = useState(currentOwner);
  const [businessName, setBusinessName] = useState(currentBusiness);
  const [contactIdentifier, setContactIdentifier] = useState(currentContact);
  const [businessType, setBusinessType] = useState(currentType);
  const [gstin, setGstin] = useState(currentGstin);
  const [language, setLanguage] = useState(preferences.language);
  const [notifications, setNotifications] = useState(preferences.notifications);
  const [reset, setReset] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    setOwnerName(currentOwner);
    setBusinessName(currentBusiness);
    setContactIdentifier(currentContact);
    setBusinessType(currentType);
    setGstin(currentGstin);
  }, [currentOwner, currentBusiness, currentContact, currentType, currentGstin]);

  useEffect(() => {
    setLanguage(preferences.language);
    setNotifications(preferences.notifications);
  }, [preferences]);

  function startEditing() {
    setOwnerName(currentOwner);
    setBusinessName(currentBusiness);
    setContactIdentifier(currentContact);
    setBusinessType(currentType);
    setGstin(currentGstin);
    setEditing(true);
  }

  function cancelEditing() {
    setOwnerName(currentOwner);
    setBusinessName(currentBusiness);
    setContactIdentifier(currentContact);
    setBusinessType(currentType);
    setGstin(currentGstin);
    setEditing(false);
  }

  async function saveProfile() {
    if (!businessName.trim() || !ownerName.trim()) {
      toast.error("Enter shop and owner names.");
      return;
    }
    const formattedGstin = gstin.trim().toUpperCase();
    if (formattedGstin && !/^[0-9]{2}[A-Z0-9]{13}$/.test(formattedGstin)) {
      toast.error("Enter a valid 15-character GSTIN or leave it blank.");
      return;
    }
    setBusy(true);
    try {
      await updateMerchantProfile({
        owner_name: ownerName.trim(),
        business_name: businessName.trim(),
        contact_identifier: contactIdentifier.trim(),
        business_type: businessType,
        gstin: formattedGstin || null,
        language,
        notifications,
      });
      setEditing(false);
      toast.success("Merchant details updated.");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Could not save merchant profile.");
    } finally {
      setBusy(false);
    }
  }

  async function savePreferences(nextLanguage: string, nextNotifications: boolean) {
    setBusy(true);
    try {
      await updateMerchantProfile({
        language: nextLanguage,
        notifications: nextNotifications,
      });
      toast.success(`Language & preferences updated (${nextLanguage}).`);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Could not update preferences.");
    } finally {
      setBusy(false);
    }
  }

  async function handleClear() {
    setBusy(true);
    try {
      await clearMerchantData();
      setReset(false);
      toast.success("All ledger records cleared.");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Could not clear ledger records.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <Heading title={tr("settings.title")} subtitle={tr("settings.subtitle")}>
        <Button variant="outline" onClick={() => void signOut()}>
          <LogOut /> {tr("settings.signOut")}
        </Button>
        {!editing ? (
          <Button onClick={startEditing}>
            <Pencil /> {tr("settings.changeDetails")}
          </Button>
        ) : (
          <>
            <Button variant="outline" disabled={busy} onClick={cancelEditing}>
              <X /> {tr("common.cancel")}
            </Button>
            <Button disabled={busy} onClick={() => void saveProfile()}>
              <Save /> {tr("settings.saveChanges")}
            </Button>
          </>
        )}
      </Heading>
      <div className="workspace">
        <section className="panel form-panel">
          <div className="flex justify-between gap-3 items-center mb-5">
            <div className="flex gap-3 items-center">
              <span className="stat-icon">
                <Store />
              </span>
              <div>
                <h2 className="mb-0">{tr("settings.merchantProfile")}</h2>
                <p className="subtext">
                  {editing ? tr("settings.editingDetailsSub") : tr("settings.currentDetailsSub")}
                </p>
              </div>
            </div>
            {!editing && (
              <Button variant="outline" size="sm" onClick={startEditing}>
                <Pencil size={13} /> {tr("settings.changeDetails")}
              </Button>
            )}
          </div>

          {!editing ? (
            <div className="detail-list mt-2">
              <div>
                <span>{tr("settings.ownerName")}</span>
                <strong>{currentOwner}</strong>
              </div>
              <div>
                <span>{tr("settings.businessName")}</span>
                <strong>{currentBusiness}</strong>
              </div>
              <div>
                <span>{tr("settings.contact")}</span>
                <strong>{currentContact || "—"}</strong>
              </div>
              <div>
                <span>{tr("settings.businessType")}</span>
                <strong>{currentType}</strong>
              </div>
              <div>
                <span>{tr("settings.gstin")}</span>
                <strong>{currentGstin || tr("settings.notProvided")}</strong>
              </div>
            </div>
          ) : (
            <div className="form-grid">
              <label className="field wide">
                {tr("settings.businessName")}
                <input
                  value={businessName}
                  onChange={(e) => setBusinessName(e.target.value)}
                />
              </label>
              <label className="field">
                {tr("settings.ownerName")}
                <input
                  value={ownerName}
                  onChange={(e) => setOwnerName(e.target.value)}
                />
              </label>
              <label className="field">
                {tr("settings.businessType")}
                <select
                  value={businessType}
                  onChange={(e) => setBusinessType(e.target.value)}
                >
                  {businessTypes.map((type) => (
                    <option key={type}>{type}</option>
                  ))}
                </select>
              </label>
              <label className="field wide">
                {tr("settings.contact")}
                <input
                  value={contactIdentifier}
                  onChange={(e) => setContactIdentifier(e.target.value)}
                />
              </label>
              <label className="field wide">
                {tr("settings.gstin")}
                <input
                  maxLength={15}
                  value={gstin}
                  placeholder="15-character GSTIN"
                  onChange={(e) => setGstin(e.target.value.toUpperCase())}
                />
              </label>
            </div>
          )}

          <Notice>
            Profile details are synced with your Supabase account and <code>merchants</code> table.
          </Notice>
        </section>
        <div>
          <section className="panel form-panel">
            <h2>{tr("settings.preferences")}</h2>
            <label className="field mt-6">
              {tr("settings.preferredLanguage")}
              <select
                value={language}
                onChange={(e) => {
                  const next = e.target.value;
                  setLanguage(next);
                  void savePreferences(next, notifications);
                }}
              >
                <option value="English">English</option>
                <option value="Hindi">Hindi (हिन्दी)</option>
                <option value="Marathi">Marathi (मराठी)</option>
              </select>
            </label>
            <p className="text-[10px] text-muted-foreground mt-2">
              {tr("settings.languageHelp")}
            </p>
            <div className="flex justify-between gap-4 items-center mt-7">
              <div>
                <h3 className="text-sm font-medium">{tr("settings.notifications")}</h3>
                <p className="subtext">{tr("settings.notificationsSub")}</p>
              </div>
              <Switch
                checked={notifications}
                aria-label="Enable notifications"
                onCheckedChange={(checked) => {
                  setNotifications(checked);
                  void savePreferences(language, checked);
                }}
              />
            </div>
          </section>
          <section className="panel form-panel mt-5">
            <h2>{tr("settings.ledgerData")}</h2>
            <p className="subtext">{tr("settings.ledgerDataSub")}</p>
            <Button variant="outline" className="mt-5" onClick={() => setReset(true)}>
              <RotateCcw /> {tr("settings.clearLedger")}
            </Button>
          </section>
        </div>
      </div>
      {reset && (
        <Modal title="Clear all ledger data?" onClose={() => setReset(false)}>
          <p className="subtext my-6">
            All customers, transactions, and invoices for this account will be deleted from
            Supabase, resetting balances to ₹0. Your merchant profile will be kept.
          </p>
          <Button
            variant="destructive"
            disabled={busy}
            onClick={() => void handleClear()}
          >
            {tr("settings.clearLedger")}
          </Button>
        </Modal>
      )}
    </>
  );
}
