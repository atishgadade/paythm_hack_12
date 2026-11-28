import { useEffect, useState } from "react";
import { Save, Store, RotateCcw } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { useDemo } from "./store";
import { initialState } from "./model";
import { Heading, Notice, Modal } from "./ui";
export function Settings() {
  const { state, update } = useDemo();
  const [profile, setProfile] = useState(state.profile);
  const [reset, setReset] = useState(false);
  useEffect(() => {
    setProfile(state.profile);
  }, [state.profile]);
  return (
    <>
      <Heading
        title="Make yourself at home."
        subtitle="Your shop details and workspace preferences."
      >
        <Button
          onClick={() => {
            if (!profile.shop.trim() || !profile.owner.trim()) {
              toast.error("Enter shop and owner names.");
              return;
            }
            update((s) => ({ ...s, profile }));
            toast.success("Merchant profile saved.");
          }}
        >
          <Save /> Save changes
        </Button>
      </Heading>
      <div className="workspace">
        <section className="panel form-panel">
          <div className="flex gap-3 items-center mb-5">
            <span className="stat-icon">
              <Store />
            </span>
            <h2 className="mb-0">Merchant profile</h2>
          </div>
          <div className="form-grid">
            <label className="field wide">
              Shop name
              <input
                value={profile.shop}
                onChange={(e) => setProfile({ ...profile, shop: e.target.value })}
              />
            </label>
            <label className="field">
              Owner name
              <input
                value={profile.owner}
                onChange={(e) => setProfile({ ...profile, owner: e.target.value })}
              />
            </label>
            <label className="field">
              Merchant ID
              <input value="DEMO-1024" readOnly />
            </label>
            <label className="field">
              Business type
              <input value="Retail / Kirana" readOnly />
            </label>
            <label className="field">
              Phone number
              <input
                type="tel"
                value={profile.phone}
                onChange={(e) => setProfile({ ...profile, phone: e.target.value })}
              />
            </label>
            <label className="field wide">
              Demo GSTIN
              <input
                value={profile.gstin}
                onChange={(e) => setProfile({ ...profile, gstin: e.target.value.toUpperCase() })}
              />
            </label>
          </div>
          <Notice>Demo merchant profile. GST registration and identifiers are not verified.</Notice>
        </section>
        <div>
          <section className="panel form-panel">
            <h2>Workspace preferences</h2>
            <label className="field mt-6">
              Preferred language
              <select
                value={profile.language}
                onChange={(e) => setProfile({ ...profile, language: e.target.value })}
              >
                <option>English</option>
                <option>Hindi</option>
                <option>Marathi</option>
              </select>
            </label>
            <p className="text-[10px] text-muted-foreground mt-2">
              Preference saved for future language support; this demo displays English.
            </p>
            <div className="flex justify-between gap-4 items-center mt-7">
              <div>
                <h3 className="text-sm font-medium">Notifications</h3>
                <p className="subtext">Show the workspace alert indicator</p>
              </div>
              <Switch
                checked={profile.notifications}
                aria-label="Enable notifications"
                onCheckedChange={(checked) => setProfile({ ...profile, notifications: checked })}
              />
            </div>
          </section>
          <section className="panel form-panel mt-5">
            <h2>Demo environment</h2>
            <p className="subtext">
              Your demo records are saved in this browser. Start over with the original sample data
              anytime.
            </p>
            <Button variant="outline" className="mt-5" onClick={() => setReset(true)}>
              <RotateCcw /> Reset demo data
            </Button>
          </section>
        </div>
      </div>
      {reset && (
        <Modal title="Reset demo data?" onClose={() => setReset(false)}>
          <p className="subtext my-6">
            All records added in this browser will be removed. The original merchant, invoice and
            ledger samples will be restored.
          </p>
          <Button
            variant="destructive"
            onClick={() => {
              update(() => initialState);
              setProfile(initialState.profile);
              setReset(false);
              toast.success("Original demo data restored.");
            }}
          >
            Reset demo data
          </Button>
        </Modal>
      )}
    </>
  );
}
