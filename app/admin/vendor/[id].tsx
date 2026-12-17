// Vendor editor — handles both /admin/vendor/new and /admin/vendor/{id}
// with tabbed sections covering all 30+ fields plus services & products.
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { KeyboardAwareScrollView } from "react-native-keyboard-controller";
import { useLocalSearchParams, useRouter } from "expo-router";

import { apiFetch } from "@/src/auth";
import { luxe, spacing } from "@/src/theme";
import { AdminHeader } from "@/src/admin/AdminHeader";

type Vendor = Record<string, any>;
type Category = { key: string; en: string; fr: string };

const TABS = [
  { key: "basic", label: "Basic", icon: "person-circle-outline" },
  { key: "location", label: "Location", icon: "location-outline" },
  { key: "online", label: "Online", icon: "globe-outline" },
  { key: "pricing", label: "Pricing", icon: "pricetag-outline" },
  { key: "services", label: "Services", icon: "options-outline" },
  { key: "products", label: "Products", icon: "cube-outline" },
] as const;

type TabKey = (typeof TABS)[number]["key"];

export default function VendorEditor() {
  const router = useRouter();
  const params = useLocalSearchParams<{ id: string; category?: string }>();
  const isNew = params.id === "new";

  const [tab, setTab] = useState<TabKey>("basic");
  const [v, setV] = useState<Vendor>({
    name: "",
    category: params.category || "",
    currency: "FCFA",
    active: true,
    approved: true,
    featured: false,
    premium: false,
    services: [],
    products: [],
  });
  const [cats, setCats] = useState<Category[]>([]);
  const [busy, setBusy] = useState(!isNew);
  const [saving, setSaving] = useState(false);

  // Load existing vendor + categories
  useEffect(() => {
    apiFetch<{ items: Category[] }>("/admin/categories").then((r) => setCats(r.items || []));
    if (!isNew) {
      apiFetch<Vendor>(`/admin/vendors/${params.id}`)
        .then((data) => setV({ services: [], products: [], ...data }))
        .finally(() => setBusy(false));
    }
  }, [params.id, isNew]);

  const set = useCallback(<K extends string>(key: K, value: any) => {
    setV((prev) => ({ ...prev, [key]: value }));
  }, []);

  const save = async () => {
    if (!v.name) {
      Alert.alert("Required", "Vendor name is required");
      setTab("basic");
      return;
    }
    setSaving(true);
    try {
      const { services, products, vendor_id, ...payload } = v;
      if (isNew) {
        const created = await apiFetch<Vendor>("/admin/vendors", {
          method: "POST",
          body: JSON.stringify(payload),
        });
        router.replace(`/admin/vendor/${created.vendor_id}`);
      } else {
        await apiFetch(`/admin/vendors/${params.id}`, {
          method: "PUT",
          body: JSON.stringify(payload),
        });
        Alert.alert("Saved", "Vendor updated successfully");
      }
    } catch (e: any) {
      Alert.alert("Error", String(e?.message || e));
    } finally {
      setSaving(false);
    }
  };

  const remove = () => {
    if (isNew) return;
    Alert.alert(`Delete \u201c${v.name}\u201d?`, "This is permanent.", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Delete", style: "destructive",
        onPress: async () => {
          await apiFetch(`/admin/vendors/${params.id}`, { method: "DELETE" });
          router.back();
        },
      },
    ]);
  };

  if (busy) {
    return <View style={{ flex: 1, alignItems: "center", justifyContent: "center" }}><ActivityIndicator color={luxe.rose} /></View>;
  }

  return (
    <>
      <AdminHeader
        title={isNew ? "New Vendor" : v.name || "Vendor"}
        subtitle={isNew ? "Fill in all sections" : v.category}
        right={
          <Pressable onPress={save} style={s.saveBtn} disabled={saving} testID="vendor-save-btn">
            {saving ? <ActivityIndicator color="#fff" size="small" /> : <Text style={s.saveTxt}>Save</Text>}
          </Pressable>
        }
      />

      {/* tab bar */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.tabBar}>
        {TABS.map((t) => (
          <Pressable
            key={t.key}
            onPress={() => setTab(t.key)}
            style={[s.tab, tab === t.key && s.tabActive]}
            testID={`tab-${t.key}`}
          >
            <Ionicons name={t.icon as any} size={14} color={tab === t.key ? "#fff" : luxe.rose} />
            <Text style={[s.tabTxt, tab === t.key && { color: "#fff" }]}>{t.label}</Text>
          </Pressable>
        ))}
      </ScrollView>

      <KeyboardAwareScrollView
        contentContainerStyle={{ padding: spacing.lg, paddingBottom: 100, gap: 12 }}
        bottomOffset={20}
      >
        {tab === "basic" && (
          <>
            <Field label="Vendor Name *" value={v.name} onChange={(x) => set("name", x)} />
            <Field label="Logo URL or base64" value={v.logo} onChange={(x) => set("logo", x)} multiline />
            <Field label="Cover Banner URL" value={v.cover} onChange={(x) => set("cover", x)} multiline />
            {(v.cover || v.logo) ? (
              <View style={{ flexDirection: "row", gap: 8 }}>
                {v.logo ? <Image source={{ uri: v.logo }} style={s.preview} /> : null}
                {v.cover ? <Image source={{ uri: v.cover }} style={[s.preview, { flex: 1 }]} /> : null}
              </View>
            ) : null}
            <CategoryPicker
              cats={cats}
              value={v.category}
              onChange={(x) => set("category", x)}
            />
            <Field label="Business Description" value={v.description} onChange={(x) => set("description", x)} multiline />
            <Field label="Contact Person" value={v.contact_person} onChange={(x) => set("contact_person", x)} />
            <Field label="Email" value={v.email} onChange={(x) => set("email", x)} keyboardType="email-address" />
            <Field label="Phone" value={v.phone} onChange={(x) => set("phone", x)} keyboardType="phone-pad" />
            <Field label="WhatsApp" value={v.whatsapp} onChange={(x) => set("whatsapp", x)} keyboardType="phone-pad" />
            <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
              <FlagToggle label="Active" on={v.active} onPress={() => set("active", !v.active)} />
              <FlagToggle label="Approved" on={v.approved} onPress={() => set("approved", !v.approved)} />
              <FlagToggle label="Featured" on={v.featured} onPress={() => set("featured", !v.featured)} />
              <FlagToggle label="Premium" on={v.premium} onPress={() => set("premium", !v.premium)} />
            </View>
          </>
        )}

        {tab === "location" && (
          <>
            <Field label="Country" value={v.country} onChange={(x) => set("country", x)} />
            <Field label="City" value={v.city} onChange={(x) => set("city", x)} />
            <Field label="Address" value={v.address} onChange={(x) => set("address", x)} multiline />
            <Field label="Location label (for cards)" value={v.location} onChange={(x) => set("location", x)} />
            <Field label="Google Maps URL" value={v.maps_url} onChange={(x) => set("maps_url", x)} multiline />
            <Field label="Service Area" value={v.service_area} onChange={(x) => set("service_area", x)} multiline />
          </>
        )}

        {tab === "online" && (
          <>
            <Field label="Website URL" value={v.website} onChange={(x) => set("website", x)} multiline />
            <Field label="Facebook URL" value={v.facebook} onChange={(x) => set("facebook", x)} multiline />
            <Field label="Instagram URL" value={v.instagram} onChange={(x) => set("instagram", x)} multiline />
            <Field label="TikTok URL" value={v.tiktok} onChange={(x) => set("tiktok", x)} multiline />
            <Field label="YouTube URL" value={v.youtube} onChange={(x) => set("youtube", x)} multiline />
          </>
        )}

        {tab === "pricing" && (
          <>
            <Field label="Starting Price" value={String(v.starting_price ?? "")} onChange={(x) => set("starting_price", Number(x) || 0)} keyboardType="numeric" />
            <Field label="Price Range (e.g. 500K – 2M FCFA)" value={v.price_range} onChange={(x) => set("price_range", x)} />
            <Field label="Currency" value={v.currency || "FCFA"} onChange={(x) => set("currency", x)} />
            <Field label="Years of Experience" value={String(v.years_experience ?? "")} onChange={(x) => set("years_experience", Number(x) || 0)} keyboardType="numeric" />
            <Field label="Team Size" value={String(v.team_size ?? "")} onChange={(x) => set("team_size", Number(x) || 0)} keyboardType="numeric" />
            <Field label="Languages (comma separated)" value={v.languages} onChange={(x) => set("languages", x)} />
            <Field label="Availability Status" value={v.availability} onChange={(x) => set("availability", x)} />
            <FlagToggle label="Custom Quote Available" on={v.custom_quote} onPress={() => set("custom_quote", !v.custom_quote)} />
          </>
        )}

        {tab === "services" && !isNew && (
          <ServicesEditor vendorId={params.id as string} initial={v.services || []} onChanged={(srv) => set("services", srv)} />
        )}
        {tab === "services" && isNew && (
          <Hint text="Save the vendor first, then come back here to add services." />
        )}

        {tab === "products" && !isNew && (
          <ProductsEditor vendorId={params.id as string} initial={v.products || []} onChanged={(prd) => set("products", prd)} />
        )}
        {tab === "products" && isNew && (
          <Hint text="Save the vendor first, then come back here to add products." />
        )}

        {!isNew && tab === "basic" && (
          <Pressable onPress={remove} style={s.deleteBtn} testID="vendor-delete-btn">
            <Ionicons name="trash-outline" size={16} color="#DC2626" />
            <Text style={{ color: "#DC2626", fontWeight: "700" }}>Delete Vendor</Text>
          </Pressable>
        )}
      </KeyboardAwareScrollView>
    </>
  );
}

// ─── Subcomponents ────────────────────────────────────────────────────
function Field({ label, value, onChange, multiline, keyboardType, disabled }: {
  label: string; value?: string; onChange: (v: string) => void;
  multiline?: boolean; keyboardType?: any; disabled?: boolean;
}) {
  return (
    <View>
      <Text style={s.fieldLabel}>{label}</Text>
      <TextInput
        value={value || ""}
        onChangeText={onChange}
        multiline={multiline}
        keyboardType={keyboardType}
        editable={!disabled}
        placeholderTextColor={luxe.textMuted}
        style={[s.fieldInput, multiline && { minHeight: 70, textAlignVertical: "top" }]}
      />
    </View>
  );
}

function FlagToggle({ label, on, onPress }: { label: string; on?: boolean; onPress: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      style={{
        flexDirection: "row", alignItems: "center", gap: 6,
        paddingHorizontal: 12, paddingVertical: 8, borderRadius: 999,
        backgroundColor: on ? luxe.rose + "22" : "#F3F4F6",
      }}
    >
      <Ionicons name={on ? "checkmark-circle" : "ellipse-outline"} size={14} color={on ? luxe.rose : luxe.textMuted} />
      <Text style={{ fontSize: 12, fontWeight: "700", color: on ? luxe.rose : luxe.textMuted }}>{label}</Text>
    </Pressable>
  );
}

function CategoryPicker({ cats, value, onChange }: { cats: Category[]; value?: string; onChange: (v: string) => void }) {
  return (
    <View>
      <Text style={s.fieldLabel}>Vendor Category</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6 }}>
        {cats.map((c) => (
          <Pressable
            key={c.key}
            onPress={() => onChange(c.key)}
            style={[
              { paddingHorizontal: 12, paddingVertical: 8, borderRadius: 999, backgroundColor: "#fff", borderWidth: 1, borderColor: luxe.borderSoft },
              value === c.key && { backgroundColor: luxe.rose, borderColor: luxe.rose },
            ]}
          >
            <Text style={{ fontSize: 11, fontWeight: "600", color: value === c.key ? "#fff" : luxe.textHeading }}>
              {c.en}
            </Text>
          </Pressable>
        ))}
      </ScrollView>
    </View>
  );
}

function Hint({ text }: { text: string }) {
  return (
    <View style={{ padding: 16, backgroundColor: luxe.blushWash, borderRadius: 14, alignItems: "center", gap: 8 }}>
      <Ionicons name="information-circle" size={22} color={luxe.rose} />
      <Text style={{ color: luxe.textBody, fontSize: 13, textAlign: "center" }}>{text}</Text>
    </View>
  );
}

// ─── Services editor ──────────────────────────────────────────────────
function ServicesEditor({ vendorId, initial, onChanged }: { vendorId: string; initial: any[]; onChanged: (s: any[]) => void }) {
  const [items, setItems] = useState<any[]>(initial);
  const [draft, setDraft] = useState<any>({ title: "", description: "", starting_price: "", duration: "", active: true });

  const reload = async () => {
    const r = await apiFetch<any>(`/admin/vendors/${vendorId}`);
    setItems(r.services || []);
    onChanged(r.services || []);
  };

  const add = async () => {
    if (!draft.title) { Alert.alert("Required", "Service title required"); return; }
    await apiFetch(`/admin/vendors/${vendorId}/services`, {
      method: "POST",
      body: JSON.stringify({ ...draft, starting_price: Number(draft.starting_price) || 0 }),
    });
    setDraft({ title: "", description: "", starting_price: "", duration: "", active: true });
    reload();
  };

  const remove = async (id: string) => {
    await apiFetch(`/admin/services/${id}`, { method: "DELETE" });
    reload();
  };

  return (
    <>
      <Text style={s.subtitle}>{items.length} service(s)</Text>
      {items.map((it) => (
        <View key={it.service_id} style={s.itemCard}>
          <View style={{ flex: 1 }}>
            <Text style={s.itemTitle}>{it.title}</Text>
            {it.description ? <Text style={s.itemSub} numberOfLines={2}>{it.description}</Text> : null}
            <Text style={s.itemPrice}>{it.starting_price ? `${it.starting_price.toLocaleString()} FCFA` : "—"}{it.duration ? ` • ${it.duration}` : ""}</Text>
          </View>
          <Pressable onPress={() => remove(it.service_id)} hitSlop={8}>
            <Ionicons name="trash-outline" size={18} color="#DC2626" />
          </Pressable>
        </View>
      ))}
      <View style={s.formCard}>
        <Text style={s.formTitle}>Add New Service</Text>
        <Field label="Title *" value={draft.title} onChange={(x) => setDraft({ ...draft, title: x })} />
        <Field label="Description" value={draft.description} onChange={(x) => setDraft({ ...draft, description: x })} multiline />
        <Field label="Starting Price (FCFA)" value={draft.starting_price} onChange={(x) => setDraft({ ...draft, starting_price: x })} keyboardType="numeric" />
        <Field label="Duration (e.g. 8 hours)" value={draft.duration} onChange={(x) => setDraft({ ...draft, duration: x })} />
        <Pressable onPress={add} style={s.addItemBtn} testID="add-service-btn">
          <Ionicons name="add" size={16} color="#fff" />
          <Text style={s.addItemTxt}>Add Service</Text>
        </Pressable>
      </View>
    </>
  );
}

// ─── Products editor ──────────────────────────────────────────────────
function ProductsEditor({ vendorId, initial, onChanged }: { vendorId: string; initial: any[]; onChanged: (s: any[]) => void }) {
  const [items, setItems] = useState<any[]>(initial);
  const [draft, setDraft] = useState<any>({ name: "", description: "", category: "", price: "", discount_price: "", sku: "", available: true });

  const reload = async () => {
    const r = await apiFetch<any>(`/admin/vendors/${vendorId}`);
    setItems(r.products || []);
    onChanged(r.products || []);
  };

  const add = async () => {
    if (!draft.name) { Alert.alert("Required", "Product name required"); return; }
    await apiFetch(`/admin/vendors/${vendorId}/products`, {
      method: "POST",
      body: JSON.stringify({
        ...draft,
        price: Number(draft.price) || 0,
        discount_price: draft.discount_price ? Number(draft.discount_price) : undefined,
      }),
    });
    setDraft({ name: "", description: "", category: "", price: "", discount_price: "", sku: "", available: true });
    reload();
  };

  const remove = async (id: string) => {
    await apiFetch(`/admin/products/${id}`, { method: "DELETE" });
    reload();
  };

  return (
    <>
      <Text style={s.subtitle}>{items.length} product(s)</Text>
      {items.map((it) => (
        <View key={it.product_id} style={s.itemCard}>
          <View style={{ flex: 1 }}>
            <Text style={s.itemTitle}>{it.name}</Text>
            {it.description ? <Text style={s.itemSub} numberOfLines={2}>{it.description}</Text> : null}
            <Text style={s.itemPrice}>
              {it.price ? `${it.price.toLocaleString()} FCFA` : "—"}
              {it.discount_price ? `  (Sale: ${it.discount_price.toLocaleString()} FCFA)` : ""}
              {it.sku ? `  • SKU: ${it.sku}` : ""}
            </Text>
          </View>
          <Pressable onPress={() => remove(it.product_id)} hitSlop={8}>
            <Ionicons name="trash-outline" size={18} color="#DC2626" />
          </Pressable>
        </View>
      ))}
      <View style={s.formCard}>
        <Text style={s.formTitle}>Add New Product</Text>
        <Field label="Name *" value={draft.name} onChange={(x) => setDraft({ ...draft, name: x })} />
        <Field label="Description" value={draft.description} onChange={(x) => setDraft({ ...draft, description: x })} multiline />
        <Field label="Category" value={draft.category} onChange={(x) => setDraft({ ...draft, category: x })} />
        <Field label="Price (FCFA)" value={draft.price} onChange={(x) => setDraft({ ...draft, price: x })} keyboardType="numeric" />
        <Field label="Discount Price (optional)" value={draft.discount_price} onChange={(x) => setDraft({ ...draft, discount_price: x })} keyboardType="numeric" />
        <Field label="SKU" value={draft.sku} onChange={(x) => setDraft({ ...draft, sku: x })} />
        <Pressable onPress={add} style={s.addItemBtn} testID="add-product-btn">
          <Ionicons name="add" size={16} color="#fff" />
          <Text style={s.addItemTxt}>Add Product</Text>
        </Pressable>
      </View>
    </>
  );
}

const s = StyleSheet.create({
  saveBtn: {
    paddingHorizontal: 14, paddingVertical: 8, borderRadius: 999,
    backgroundColor: luxe.rose, minWidth: 70, alignItems: "center",
  },
  saveTxt: { color: "#fff", fontWeight: "700", fontSize: 13 },
  tabBar: { paddingHorizontal: spacing.lg, gap: 6, paddingBottom: spacing.md },
  tab: {
    flexDirection: "row", alignItems: "center", gap: 5,
    paddingHorizontal: 12, paddingVertical: 8, borderRadius: 999,
    backgroundColor: "#fff", borderWidth: 1, borderColor: luxe.borderSoft,
  },
  tabActive: { backgroundColor: luxe.rose, borderColor: luxe.rose },
  tabTxt: { fontSize: 12, fontWeight: "700", color: luxe.textHeading },
  fieldLabel: {
    fontSize: 10, color: luxe.textMuted, fontWeight: "800",
    marginBottom: 4, letterSpacing: 0.5,
  },
  fieldInput: {
    backgroundColor: "#fff", borderRadius: 12, paddingHorizontal: 14, paddingVertical: 10,
    borderWidth: 1, borderColor: luxe.borderSoft, fontSize: 14, color: luxe.textHeading,
  },
  preview: { width: 80, height: 60, borderRadius: 8, backgroundColor: luxe.blushSoft },
  deleteBtn: {
    flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8,
    padding: 14, borderRadius: 12, borderWidth: 1, borderColor: "#FEE2E2",
    backgroundColor: "#FEF2F2", marginTop: 20,
  },
  subtitle: { fontSize: 12, color: luxe.textMuted, fontWeight: "700", textTransform: "uppercase", letterSpacing: 0.5 },
  itemCard: {
    flexDirection: "row", alignItems: "center", gap: 10,
    backgroundColor: "#fff", borderRadius: 12, padding: 12,
    borderWidth: 1, borderColor: luxe.borderSoft,
  },
  itemTitle: { fontSize: 14, fontWeight: "700", color: luxe.textHeading },
  itemSub: { fontSize: 11, color: luxe.textMuted, marginTop: 2 },
  itemPrice: { fontSize: 11, color: luxe.rose, marginTop: 4, fontWeight: "700" },
  formCard: {
    backgroundColor: luxe.blushWash, borderRadius: 14, padding: 14, gap: 10,
    borderWidth: 1, borderColor: luxe.borderSoft,
  },
  formTitle: { fontSize: 13, fontWeight: "800", color: luxe.textHeading, marginBottom: 4 },
  addItemBtn: {
    flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 6,
    backgroundColor: luxe.rose, paddingVertical: 12, borderRadius: 12,
  },
  addItemTxt: { color: "#fff", fontWeight: "700", fontSize: 13 },
});
