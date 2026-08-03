import { Colors, Fonts, Layout, Spacing } from "@/constants/theme";
import {
  deleteReceipt,
  getReceiptById,
  Receipt,
  reprocessReceipt,
  updateReceipt,
  pollReceiptStatus,
} from "@/services/receiptService";
import { Image } from "expo-image";
import { Ionicons } from "@expo/vector-icons";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";

export default function ReceiptDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const [isEditing, setIsEditing] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [receipt, setReceipt] = useState<Receipt | null>(null);
  const [editVendor, setEditVendor] = useState("");
  const [editDate, setEditDate] = useState("");
  const [editCurrency, setEditCurrency] = useState("");
  const [editTotal, setEditTotal] = useState("");
  const [editItems, setEditItems] = useState<any[]>([]);

  useEffect(() => {
    loadReceipt();
  }, [id]);

  const loadReceipt = async () => {
    try {
      setLoading(true);
      const data = await getReceiptById(id);
      setReceipt(data);
      setEditVendor(data.vendorName);
      setEditDate(data.date);
      setEditCurrency(data.currency ?? "USD");
      setEditTotal(String(data.totalAmount));
      setEditItems(data.items ?? []);
    } catch (e: any) {
      Alert.alert("Error", e.message ?? "Could not load receipt");
    } finally {
      setLoading(false);
    }
  };

  const startEditing = () => {
    if (!receipt) return;
    setEditVendor(receipt.vendorName);
    setEditDate(receipt.date);
    setEditCurrency(receipt.currency ?? "USD");
    setEditTotal(String(receipt.totalAmount));
    setEditItems(receipt.items ?? []);
    setIsEditing(true);
  };

  const updateItemField = (index: number, field: string, val: string) => {
    setEditItems((prev) => {
      const copy = [...prev];
      if (field === "qty") {
        copy[index] = { ...copy[index], qty: parseInt(val) || 0 };
      } else if (field === "price") {
        copy[index] = { ...copy[index], price: parseFloat(val) || 0 };
      } else {
        copy[index] = { ...copy[index], name: val };
      }
      return copy;
    });
  };

  const deleteItemRow = (index: number) => {
    setEditItems((prev) => prev.filter((_, i) => i !== index));
  };

  const addItemRow = () => {
    setEditItems((prev) => [
      ...prev,
      {
        id: Math.random().toString(),
        name: "",
        qty: 1,
        price: 0,
      },
    ]);
  };

  const handleSave = async () => {
    if (!receipt) return;
    setSaving(true);
    try {
      let parsedDate = editDate;
      const dateObj = new Date(editDate);
      if (!isNaN(dateObj.getTime())) {
        parsedDate = dateObj.toISOString().split("T")[0];
      }

      const updated = await updateReceipt(receipt._id, {
        vendorName: editVendor,
        purchaseDate: parsedDate,
        currency: editCurrency,
        totalAmount: parseFloat(editTotal) || 0,
        items: editItems.map((item) => ({
          name: item.name || "Item",
          quantity: Number(item.qty) || 0,
          totalPrice: Number(item.price) || 0,
        })) as any,
      });
      loadReceipt();
      setIsEditing(false);
    } catch (e: any) {
      Alert.alert("Save failed", e.message);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = () => {
    Alert.alert(
      "Delete Receipt",
      "Are you sure you want to delete this receipt?",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete",
          style: "destructive",
          onPress: async () => {
            try {
              await deleteReceipt(receipt!._id);
              router.back();
            } catch (e: any) {
              Alert.alert("Delete failed", e.message);
            }
          },
        },
      ],
    );
  };

  const handleReprocess = async () => {
    if (!receipt) return;
    try {
      setLoading(true);
      const updated = await reprocessReceipt(receipt._id || (receipt as any).id);
      setReceipt(updated);
      setLoading(false); // Stop loading, let the poll handle it in the background

      pollReceiptStatus(
        updated._id || (updated as any).id,
        (doneReceipt) => {
          setReceipt(doneReceipt);
          setEditVendor(doneReceipt.vendorName);
          setEditDate(doneReceipt.date);
          setEditCurrency(doneReceipt.currency ?? "USD");
          setEditTotal(String(doneReceipt.totalAmount));
          setEditItems(doneReceipt.items ?? []);
        },
        (err) => {
          Alert.alert("Reprocess check failed", err.message);
          loadReceipt(); // fallback to reload
        }
      );
    } catch (e: any) {
      Alert.alert("Reprocess failed", e.message);
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <View
        style={[
          styles.container,
          { justifyContent: "center", alignItems: "center" },
        ]}
      >
        <ActivityIndicator size="large" color={Colors.accent} />
      </View>
    );
  }

  if (!receipt) {
    return (
      <View
        style={[
          styles.container,
          {
            justifyContent: "center",
            alignItems: "center",
            padding: Spacing.double,
          },
        ]}
      >
        <Text
          style={{
            fontFamily: Fonts.bold,
            color: Colors.textPrimary,
            fontSize: 18,
            textAlign: "center",
          }}
        >
          Receipt not found
        </Text>
        <TouchableOpacity
          onPress={() => router.back()}
          style={{ marginTop: Spacing.base }}
        >
          <Text style={{ color: Colors.accent, fontFamily: Fonts.medium }}>
            Go back
          </Text>
        </TouchableOpacity>
      </View>
    );
  }

  const isFailed = receipt.status === "failed";

  if (isFailed) {
    return (
      <View style={[styles.container, styles.failedContainer]}>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => router.back()}>
            <Ionicons name="close" size={28} color={Colors.textPrimary} />
          </TouchableOpacity>
        </View>
        <View style={styles.failedCard}>
          <Ionicons name="alert-circle-outline" size={64} color="#FF3B30" />
          <Text style={styles.failedTitle}>We couldn't read this receipt</Text>
          <TouchableOpacity
            style={styles.retryButton}
            onPress={handleReprocess}
          >
            <Text style={styles.retryButtonText}>Try Again</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.manualButton}
            onPress={startEditing}
          >
            <Text style={styles.manualButtonText}>Enter Manually</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity
          onPress={() => (isEditing ? setIsEditing(false) : router.back())}
        >
          <Ionicons
            name={isEditing ? "close" : "arrow-back"}
            size={28}
            color={Colors.textPrimary}
          />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>
          {isEditing ? "Edit Receipt" : "Receipt"}
        </Text>
        {isEditing ? (
          <TouchableOpacity onPress={handleSave} disabled={saving}>
            {saving ? (
              <ActivityIndicator size="small" color={Colors.accent} />
            ) : (
              <Text style={styles.saveText}>Save</Text>
            )}
          </TouchableOpacity>
        ) : (
          <View style={styles.headerRight}>
            <TouchableOpacity
              onPress={startEditing}
              style={styles.iconAction}
            >
              <Ionicons name="pencil" size={24} color={Colors.textPrimary} />
            </TouchableOpacity>
            <TouchableOpacity onPress={handleDelete} style={styles.iconAction}>
              <Ionicons name="trash-outline" size={24} color={"#FF3B30"} />
            </TouchableOpacity>
          </View>
        )}
      </View>

      <ScrollView showsVerticalScrollIndicator={false}>
        <View style={styles.imageContainer}>
          {receipt.imageUrl ? (
            <Image source={{ uri: receipt.imageUrl }} style={styles.mockImage} contentFit="cover" />
          ) : (
            <View style={styles.mockImage}>
              <Ionicons
                name="receipt-outline"
                size={40}
                color={Colors.textSecondary}
              />
            </View>
          )}
          {!isEditing && (
            <View
              style={[
                styles.statusBadge,
                {
                  backgroundColor:
                    receipt.status === "processed"
                      ? Colors.success
                      : receipt.status === "pending"
                        ? Colors.warning
                        : Colors.accent,
                },
              ]}
            >
              <Text style={styles.statusBadgeText}>
                {receipt.status === "processed"
                  ? "Processed ✓"
                  : receipt.status === "pending"
                    ? "Pending..."
                    : receipt.status === "manually_edited"
                      ? "Edited ✎"
                      : receipt.status}
              </Text>
            </View>
          )}
        </View>

        <View style={styles.section}>
          {isEditing ? (
            <>
              <TextInput
                style={styles.editInputLarge}
                value={editVendor}
                onChangeText={setEditVendor}
              />
              <View style={styles.row}>
                <TextInput
                  style={styles.editInputHalf}
                  value={editDate}
                  onChangeText={setEditDate}
                />
                <TextInput
                  style={styles.editInputHalf}
                  value={editCurrency}
                  onChangeText={setEditCurrency}
                />
              </View>
            </>
          ) : (
            <>
              <Text style={styles.vendorText}>{receipt.vendorName}</Text>
              <Text style={styles.dateText}>
                {receipt.date} · {receipt.currency ?? "USD"}
              </Text>
            </>
          )}
        </View>

        <View style={styles.section}>
          <View style={styles.itemsHeader}>
            <Text style={styles.sectionTitle}>Items</Text>
            <View style={styles.itemCountBadge}>
              <Text style={styles.itemCountText}>
                {receipt.items?.length ?? 0}
              </Text>
            </View>
          </View>

          {(isEditing ? editItems : receipt.items)?.map((item, index) => (
            <View key={item.id} style={styles.lineItem}>
              {isEditing ? (
                <View style={styles.lineItemEditRow}>
                  <TextInput
                    style={[styles.editInput, { flex: 2, marginRight: 8 }]}
                    value={item.name}
                    onChangeText={(val) => updateItemField(index, "name", val)}
                    placeholder="Item name"
                  />
                  <TextInput
                    style={[styles.editInput, { flex: 1, marginRight: 8 }]}
                    value={String(item.qty)}
                    onChangeText={(val) => updateItemField(index, "qty", val)}
                    keyboardType="numeric"
                    placeholder="Qty"
                  />
                  <TextInput
                    style={[styles.editInput, { flex: 1 }]}
                    value={String(item.price)}
                    onChangeText={(val) => updateItemField(index, "price", val)}
                    keyboardType="decimal-pad"
                    placeholder="Price"
                  />
                  <TouchableOpacity
                    onPress={() => deleteItemRow(index)}
                    style={{ justifyContent: "center", paddingLeft: 8 }}
                  >
                    <Ionicons name="trash-outline" size={20} color="#FF3B30" />
                  </TouchableOpacity>
                </View>
              ) : (
                <>
                  <Text style={styles.itemName}>
                    {item.qty}x {item.name}
                  </Text>
                  <Text style={styles.itemPrice}>${Number(item.price ?? 0).toFixed(2)}</Text>
                </>
              )}
            </View>
          ))}
          {isEditing && (
            <TouchableOpacity style={styles.addItemButton} onPress={addItemRow}>
              <Ionicons name="add-circle-outline" size={20} color={Colors.accent} />
              <Text style={styles.addItemText}>Add Item</Text>
            </TouchableOpacity>
          )}
          {(!isEditing && (!receipt.items || receipt.items.length === 0)) && (
            <Text style={styles.emptyItemsText}>
              No items detected · Tap edit to add manually
            </Text>
          )}
        </View>

        <View style={[styles.section, styles.totalSection]}>
          <Text style={styles.totalLabel}>Total</Text>
          {isEditing ? (
            <TextInput
              style={styles.editTotalInput}
              value={editTotal}
              onChangeText={setEditTotal}
              keyboardType="decimal-pad"
            />
          ) : (
            <Text style={styles.totalAmount}>${receipt.totalAmount}</Text>
          )}
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: Spacing.double,
    paddingTop: Spacing.double * 2,
    paddingBottom: Spacing.base,
    backgroundColor: Colors.card,
    ...Layout.shadow,
  },
  headerTitle: {
    fontFamily: Fonts.bold,
    fontSize: 18,
    color: Colors.textPrimary,
  },
  headerRight: { flexDirection: "row" },
  iconAction: { marginLeft: Spacing.base },
  saveText: { fontFamily: Fonts.bold, fontSize: 16, color: Colors.accent },

  imageContainer: { padding: Spacing.double, alignItems: "center" },
  mockImage: {
    width: "100%",
    height: 160,
    backgroundColor: Colors.card,
    borderRadius: Layout.borderRadius,
    justifyContent: "center",
    alignItems: "center",
    ...Layout.shadow,
  },
  statusBadge: {
    position: "absolute",
    top: Spacing.double + Spacing.base,
    right: Spacing.double + Spacing.base,
    backgroundColor: Colors.success,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
  },
  statusBadgeText: { fontFamily: Fonts.bold, fontSize: 12, color: Colors.card },

  section: { paddingHorizontal: Spacing.double, marginBottom: Spacing.double },
  vendorText: {
    fontFamily: Fonts.bold,
    fontSize: 28,
    color: Colors.textPrimary,
    marginBottom: 4,
  },
  dateText: {
    fontFamily: Fonts.regular,
    fontSize: 16,
    color: Colors.textSecondary,
  },

  itemsHeader: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: Spacing.base,
  },
  sectionTitle: {
    fontFamily: Fonts.bold,
    fontSize: 18,
    color: Colors.textPrimary,
  },
  itemCountBadge: {
    backgroundColor: Colors.border,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 12,
    marginLeft: Spacing.half,
  },
  itemCountText: {
    fontFamily: Fonts.medium,
    fontSize: 12,
    color: Colors.textSecondary,
  },

  lineItem: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingVertical: Spacing.base,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  lineItemEditRow: { flexDirection: "row", flex: 1 },
  itemName: {
    fontFamily: Fonts.regular,
    fontSize: 16,
    color: Colors.textPrimary,
    flex: 1,
  },
  itemPrice: {
    fontFamily: Fonts.medium,
    fontSize: 16,
    color: Colors.textPrimary,
  },
  emptyItemsText: {
    fontFamily: Fonts.regular,
    fontSize: 14,
    color: Colors.textSecondary,
    fontStyle: "italic",
    paddingVertical: Spacing.base,
  },

  totalSection: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: Spacing.base,
    paddingTop: Spacing.base,
    borderTopWidth: 2,
    borderTopColor: Colors.border,
  },
  totalLabel: {
    fontFamily: Fonts.bold,
    fontSize: 20,
    color: Colors.textPrimary,
  },
  totalAmount: { fontFamily: Fonts.bold, fontSize: 24, color: Colors.primary },

  editInputLarge: {
    fontFamily: Fonts.bold,
    fontSize: 24,
    color: Colors.textPrimary,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
    paddingVertical: Spacing.half,
    marginBottom: Spacing.base,
  },
  row: { flexDirection: "row", justifyContent: "space-between" },
  editInputHalf: {
    flex: 0.48,
    fontFamily: Fonts.regular,
    fontSize: 16,
    color: Colors.textPrimary,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
    paddingVertical: Spacing.half,
  },
  editInput: {
    backgroundColor: Colors.card,
    borderRadius: 4,
    padding: 8,
    fontFamily: Fonts.regular,
    fontSize: 14,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  editTotalInput: {
    fontFamily: Fonts.bold,
    fontSize: 24,
    color: Colors.primary,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
    width: 120,
    textAlign: "right",
  },
  addItemButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: Spacing.base,
    marginTop: Spacing.base,
    borderWidth: 1,
    borderColor: Colors.accent,
    borderStyle: "dashed",
    borderRadius: Layout.borderRadius,
  },
  addItemText: {
    fontFamily: Fonts.bold,
    fontSize: 16,
    color: Colors.accent,
    marginLeft: 8,
  },

  failedContainer: { justifyContent: "center" },
  failedCard: {
    margin: Spacing.double,
    backgroundColor: Colors.card,
    padding: Spacing.double,
    borderRadius: Layout.borderRadius,
    alignItems: "center",
    ...Layout.shadow,
  },
  failedTitle: {
    fontFamily: Fonts.bold,
    fontSize: 20,
    color: Colors.textPrimary,
    textAlign: "center",
    marginVertical: Spacing.base,
  },
  retryButton: {
    backgroundColor: Colors.accent,
    paddingVertical: Spacing.base,
    paddingHorizontal: Spacing.double,
    borderRadius: Layout.borderRadius,
    width: "100%",
    alignItems: "center",
    marginBottom: Spacing.base,
  },
  retryButtonText: { fontFamily: Fonts.bold, fontSize: 16, color: Colors.card },
  manualButton: {
    paddingVertical: Spacing.base,
    paddingHorizontal: Spacing.double,
    width: "100%",
    alignItems: "center",
  },
  manualButtonText: {
    fontFamily: Fonts.bold,
    fontSize: 16,
    color: Colors.primary,
  },
});
