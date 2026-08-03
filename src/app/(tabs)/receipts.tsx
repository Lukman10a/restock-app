import { Colors, Fonts, Layout, Spacing } from "@/constants/theme";
import { getReceipts, Receipt } from "@/services/receiptService";
import { Image } from "expo-image";
import { useRouter, useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";

const FILTERS = ["All", "Processed", "Pending", "Failed", "Edited"];

export default function ReceiptsScreen() {
  const [activeFilter, setActiveFilter] = useState("All");
  const [searchQuery, setSearchQuery] = useState("");
  const [receipts, setReceipts] = useState<Receipt[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const router = useRouter();

  const loadReceipts = async (statusFilter = activeFilter, showLoadingIndicator = true) => {
    if (showLoadingIndicator) setLoading(true);
    try {
      let apiStatus = statusFilter;
      if (statusFilter === "Edited") {
        apiStatus = "manually_edited";
      }
      const res = await getReceipts(apiStatus);
      const list = Array.isArray(res) ? res : (res as any)?.data || [];
      setReceipts(list);
    } catch (err) {
      console.error("Failed to load receipts", err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  // Reload on filter change
  useFocusEffect(
    useCallback(() => {
      loadReceipts(activeFilter);
    }, [activeFilter]),
  );

  const handleRefresh = () => {
    setRefreshing(true);
    loadReceipts(activeFilter, false);
  };

  const filteredReceipts = receipts.filter((item) => {
    const query = searchQuery.toLowerCase().trim();
    if (!query) return true;
    const vendorMatch = item.vendorName?.toLowerCase().includes(query);
    const amountMatch = String(item.totalAmount ?? "").includes(query);
    return vendorMatch || amountMatch;
  });

  const renderReceipt = ({ item }: { item: Receipt }) => (
    <TouchableOpacity
      style={styles.receiptCard}
      onPress={() => {
        router.push(`/receipt/${item._id || item.id}`);
      }}
    >
      {item.imageUrl ? (
        <Image source={{ uri: item.imageUrl }} style={styles.thumbnail} contentFit="cover" />
      ) : (
        <View style={[styles.thumbnail, { backgroundColor: Colors.border }]} />
      )}
      <View style={styles.details}>
        <Text style={styles.vendor}>{item.vendorName || "Unknown Vendor"}</Text>
        <Text style={styles.date}>
          {item.purchaseDate
            ? new Date(item.purchaseDate).toLocaleDateString()
            : item.date || ""}
        </Text>
      </View>
      <View style={styles.rightInfo}>
        <Text style={styles.amount}>
          ${Number(item.totalAmount ?? 0).toFixed(2)}
        </Text>
        <View style={[styles.badge, getBadgeStyle(item.status)]}>
          <Text style={[styles.badgeText, getBadgeTextStyle(item.status)]}>
            {item.status === "manually_edited" ? "EDITED" : item.status.toUpperCase()}
          </Text>
        </View>
      </View>
    </TouchableOpacity>
  );

  const getBadgeStyle = (status: string) => {
    const s = status ? status.toLowerCase() : "";
    switch (s) {
      case "processed":
        return { backgroundColor: Colors.success + "20" };
      case "pending":
        return { backgroundColor: Colors.warning + "20" };
      case "failed":
        return { backgroundColor: "#FF3B3020" };
      case "manually_edited":
      case "edited":
        return { backgroundColor: Colors.accent + "20" };
      default:
        return { backgroundColor: Colors.border };
    }
  };

  const getBadgeTextStyle = (status: string) => {
    const s = status ? status.toLowerCase() : "";
    switch (s) {
      case "processed":
        return { color: Colors.success };
      case "pending":
        return { color: Colors.warning };
      case "failed":
        return { color: "#FF3B30" };
      case "manually_edited":
      case "edited":
        return { color: Colors.accent };
      default:
        return { color: Colors.textSecondary };
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>My Receipts</Text>
        <TouchableOpacity style={styles.filterIcon} onPress={() => router.push("/(tabs)/profile")}>
          <Text>⚙️</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.searchContainer}>
        <TextInput
          style={styles.searchInput}
          placeholder="Search by vendor or amount..."
          placeholderTextColor={Colors.textSecondary}
          value={searchQuery}
          onChangeText={setSearchQuery}
        />
      </View>

      <View style={styles.filterBar}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.filterScroll}
        >
          {FILTERS.map((filter) => (
            <TouchableOpacity
              key={filter}
              style={[
                styles.filterChip,
                activeFilter === filter && styles.filterChipActive,
              ]}
              onPress={() => setActiveFilter(filter)}
            >
              <Text
                style={[
                  styles.filterText,
                  activeFilter === filter && styles.filterTextActive,
                ]}
              >
                {filter}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>

      {loading && filteredReceipts.length === 0 ? (
        <View style={{ flex: 1, justifyContent: "center", alignItems: "center" }}>
          <ActivityIndicator size="large" color={Colors.accent} />
        </View>
      ) : (
        <FlatList
          data={filteredReceipts}
          keyExtractor={(item) => item._id || item.id || Math.random().toString()}
          renderItem={renderReceipt}
          contentContainerStyle={styles.listContainer}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={handleRefresh} colors={[Colors.accent]} />
          }
          ListEmptyComponent={() => (
            <View style={styles.emptyState}>
              <View style={styles.emptyIcon}>
                <Text style={{ fontSize: 40 }}>📥</Text>
              </View>
              <Text style={styles.emptyTitle}>No receipts yet</Text>
              <Text style={styles.emptySubtitle}>
                Tap the scan button to add your first receipt
              </Text>
              <TouchableOpacity
                style={styles.scanButton}
                onPress={() => router.push("/(tabs)/scan")}
              >
                <Text style={styles.scanButtonText}>Scan a Receipt</Text>
              </TouchableOpacity>
            </View>
          )}
        />
      )}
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
  },
  title: { fontFamily: Fonts.bold, fontSize: 24, color: Colors.textPrimary },
  filterIcon: { padding: Spacing.half },

  searchContainer: {
    paddingHorizontal: Spacing.double,
    paddingBottom: Spacing.base,
  },
  searchInput: {
    backgroundColor: Colors.card,
    borderRadius: Layout.borderRadius,
    padding: Spacing.base,
    fontFamily: Fonts.regular,
    fontSize: 16,
    color: Colors.textPrimary,
    borderWidth: 1,
    borderColor: Colors.border,
  },

  filterBar: { paddingBottom: Spacing.base },
  filterScroll: { paddingHorizontal: Spacing.double },
  filterChip: {
    paddingHorizontal: Spacing.base,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: Colors.card,
    marginRight: Spacing.half,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  filterChipActive: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  filterText: {
    fontFamily: Fonts.medium,
    fontSize: 14,
    color: Colors.textSecondary,
  },
  filterTextActive: { color: Colors.card },

  listContainer: {
    paddingHorizontal: Spacing.double,
    paddingBottom: Spacing.double * 3,
    paddingTop: Spacing.base,
  },
  receiptCard: {
    flexDirection: "row",
    backgroundColor: Colors.card,
    padding: Spacing.base,
    borderRadius: Layout.borderRadius,
    marginBottom: Spacing.base,
    alignItems: "center",
    ...Layout.shadow,
  },
  thumbnail: {
    width: 48,
    height: 48,
    borderRadius: 8,
    backgroundColor: Colors.border,
    marginRight: Spacing.base,
    overflow: "hidden",
  },
  details: { flex: 1 },
  vendor: {
    fontFamily: Fonts.bold,
    fontSize: 16,
    color: Colors.textPrimary,
    marginBottom: 2,
  },
  date: {
    fontFamily: Fonts.regular,
    fontSize: 12,
    color: Colors.textSecondary,
  },
  rightInfo: { alignItems: "flex-end" },
  amount: {
    fontFamily: Fonts.bold,
    fontSize: 16,
    color: Colors.textPrimary,
    marginBottom: 4,
  },
  badge: { paddingHorizontal: 8, paddingVertical: 4, borderRadius: 12 },
  badgeText: { fontFamily: Fonts.medium, fontSize: 10 },

  emptyState: {
    alignItems: "center",
    justifyContent: "center",
    paddingTop: Spacing.double * 4,
  },
  emptyIcon: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: Colors.card,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: Spacing.base,
    ...Layout.shadow,
  },
  emptyTitle: {
    fontFamily: Fonts.bold,
    fontSize: 20,
    color: Colors.textPrimary,
    marginBottom: Spacing.half,
  },
  emptySubtitle: {
    fontFamily: Fonts.regular,
    fontSize: 14,
    color: Colors.textSecondary,
    textAlign: "center",
    marginHorizontal: Spacing.double,
    marginBottom: Spacing.double,
  },
  scanButton: {
    backgroundColor: Colors.accent,
    paddingHorizontal: Spacing.double,
    paddingVertical: Spacing.base,
    borderRadius: Layout.borderRadius,
  },
  scanButtonText: { fontFamily: Fonts.bold, color: Colors.card, fontSize: 16 },
});
