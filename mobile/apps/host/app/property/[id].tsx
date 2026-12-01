import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Image,
  Alert,
  Modal,
  FlatList,
} from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { Card, Button, Input, Badge, theme, Property, NEIGHBORHOODS, PROPERTY_TYPES } from '@7even/shared';
import * as ImagePicker from 'expo-image-picker';
import { Camera, Plus, X, Minus, ChevronDown, Check, Type, FileText, DollarSign, MapPin, Bed, Bath, Sparkles, Star } from 'lucide-react-native';
import { api } from '@7even/shared';

const AMENITIES_LIST = [
  { icon: '📶', label: 'WiFi' },
  { icon: '📺', label: 'TV' },
  { icon: '❄️', label: 'AC' },
  { icon: '🍳', label: 'Kitchen' },
  { icon: '🅿️', label: 'Parking' },
  { icon: '🏊', label: 'Pool' },
  { icon: '💪', label: 'Gym' },
  { icon: '🔒', label: 'Security' },
  { icon: '🧺', label: 'Laundry' },
  { icon: '🌅', label: 'Balcony' },
];

export default function PropertyFormScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams();
  const isNew = id === 'new' || !id;

  const [property, setProperty] = useState<Partial<Property>>({
    title: '',
    description: '',
    price: 0,
    neighborhood: '',
    type: 'Apartment',
    beds: 1,
    baths: 1,
    sqft: 0,
    images: [],
    amenities: [],
    highlights: [],
    status: 'draft',
  });

  const [loading, setLoading] = useState(!isNew);
  const [saving, setSaving] = useState(false);
  const [showNeighborhoodModal, setShowNeighborhoodModal] = useState(false);
  const [newHighlight, setNewHighlight] = useState('');

  useEffect(() => {
    if (!isNew && id) {
      api.getProperty(String(id))
        .then((p) => setProperty(p))
        .catch(() => {})
        .finally(() => setLoading(false));
    }
  }, [id]);

  const pickImage = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsMultipleSelection: true,
      quality: 0.8,
    });

    if (!result.canceled) {
      const uris = result.assets.map((a) => a.uri);
      setProperty((prev) => ({
        ...prev,
        images: [...(prev.images || []), ...uris],
      }));
    }
  };

  const removeImage = (index: number) => {
    setProperty((prev) => ({
      ...prev,
      images: prev.images?.filter((_, i) => i !== index) ?? [],
    }));
  };

  const toggleAmenity = (label: string) => {
    setProperty((prev) => ({
      ...prev,
      amenities: prev.amenities?.includes(label)
        ? prev.amenities.filter((a) => a !== label)
        : [...(prev.amenities || []), label],
    }));
  };

  const addHighlight = () => {
    if (newHighlight.trim()) {
      setProperty((prev) => ({
        ...prev,
        highlights: [...(prev.highlights || []), newHighlight.trim()],
      }));
      setNewHighlight('');
    }
  };

  const removeHighlight = (index: number) => {
    setProperty((prev) => ({
      ...prev,
      highlights: prev.highlights?.filter((_, i) => i !== index) ?? [],
    }));
  };

  const handleSave = async () => {
    if (!property.title || !property.description || !property.price || !property.neighborhood) {
      Alert.alert('Error', 'Please fill in all required fields');
      return;
    }

    setSaving(true);
    try {
      if (isNew) {
        const created = await api.createProperty(property);
        Alert.alert('Success', 'Property created successfully');
        router.replace(`/property/${created.id}` as any);
      } else {
        await api.updateProperty(String(id), property);
        Alert.alert('Success', 'Property updated successfully');
      }
    } catch (e: any) {
      Alert.alert('Error', e.message || 'Failed to save property');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <Text style={styles.loadingText}>Loading...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <ScrollView showsVerticalScrollIndicator={false}>
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
            <Text style={styles.backText}>← Back</Text>
          </TouchableOpacity>
          <Text style={styles.title}>{isNew ? 'Add Property' : 'Edit Property'}</Text>
          <View style={styles.headerRight} />
        </View>

        {/* Image Picker */}
        <Card style={styles.section}>
          <Text style={styles.sectionTitle}>Photos</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.imageScroll}>
            <TouchableOpacity style={styles.addImageButton} onPress={pickImage}>
              <Camera color={theme.colors.muted} size={24} />
              <Text style={styles.addImageText}>Add Photo</Text>
            </TouchableOpacity>
            {property.images?.map((uri, index) => (
              <View key={index} style={styles.imagePreview}>
                <Image source={{ uri }} style={styles.image} />
                <TouchableOpacity style={styles.removeImageButton} onPress={() => removeImage(index)}>
                  <X color="#fff" size={14} />
                </TouchableOpacity>
              </View>
            ))}
          </ScrollView>
        </Card>

        {/* Basic Info */}
        <Card style={styles.section}>
          <Text style={styles.sectionTitle}>Basic Information</Text>
          
          <Text style={styles.label}>Title *</Text>
          <Input
            placeholder="e.g. Luxury 3 Bedroom Apartment"
            value={property.title || ''}
            onChangeText={(text) => setProperty((p) => ({ ...p, title: text }))}
            style={styles.input}
          />

          <Text style={styles.label}>Description *</Text>
          <Input
            placeholder="Describe your property..."
            value={property.description || ''}
            onChangeText={(text) => setProperty((p) => ({ ...p, description: text }))}
            multiline
            style={styles.input}
          />

          <Text style={styles.label}>Price (₦/month) *</Text>
          <Input
            placeholder="e.g. 500000"
            value={property.price?.toString() || ''}
            onChangeText={(text) => setProperty((p) => ({ ...p, price: parseInt(text) || 0 }))}
            keyboardType="numeric"
            style={styles.input}
          />
        </Card>

        {/* Location & Type */}
        <Card style={styles.section}>
          <Text style={styles.sectionTitle}>Location & Type</Text>

          <Text style={styles.label}>Neighborhood *</Text>
          <TouchableOpacity
            style={[styles.input, styles.selectInput]}
            onPress={() => setShowNeighborhoodModal(true)}
          >
            <Text style={property.neighborhood ? styles.selectValue : styles.selectPlaceholder}>
              {property.neighborhood || 'Select neighborhood'}
            </Text>
            <ChevronDown color={theme.colors.muted} size={18} />
          </TouchableOpacity>

          <Text style={styles.label}>Property Type</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.typeScroll}>
            {PROPERTY_TYPES.map((type) => (
              <TouchableOpacity
                key={type}
                style={[
                  styles.typeChip,
                  property.type === type && styles.typeChipActive,
                ]}
                onPress={() => setProperty((p) => ({ ...p, type }))}
              >
                <Text
                  style={[
                    styles.typeChipText,
                    property.type === type && styles.typeChipTextActive,
                  ]}
                >
                  {type}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </Card>

        {/* Beds & Baths */}
        <Card style={styles.section}>
          <Text style={styles.sectionTitle}>Rooms</Text>
          
          <View style={styles.stepperRow}>
            <View style={styles.stepperItem}>
              <Bed color={theme.colors.primary} size={20} />
              <Text style={styles.stepperLabel}>Bedrooms</Text>
            </View>
            <View style={styles.stepperControls}>
              <TouchableOpacity
                style={styles.stepperButton}
                onPress={() => setProperty((p) => ({ ...p, beds: Math.max(1, (p.beds || 1) - 1) }))}
              >
                <Minus color={theme.colors.text} size={16} />
              </TouchableOpacity>
              <Text style={styles.stepperValue}>{property.beds}</Text>
              <TouchableOpacity
                style={styles.stepperButton}
                onPress={() => setProperty((p) => ({ ...p, beds: (p.beds || 1) + 1 }))}
              >
                <Plus color={theme.colors.text} size={16} />
              </TouchableOpacity>
            </View>
          </View>

          <View style={styles.stepperRow}>
            <View style={styles.stepperItem}>
              <Bath color={theme.colors.primary} size={20} />
              <Text style={styles.stepperLabel}>Bathrooms</Text>
            </View>
            <View style={styles.stepperControls}>
              <TouchableOpacity
                style={styles.stepperButton}
                onPress={() => setProperty((p) => ({ ...p, baths: Math.max(1, (p.baths || 1) - 1) }))}
              >
                <Minus color={theme.colors.text} size={16} />
              </TouchableOpacity>
              <Text style={styles.stepperValue}>{property.baths}</Text>
              <TouchableOpacity
                style={styles.stepperButton}
                onPress={() => setProperty((p) => ({ ...p, baths: (p.baths || 1) + 1 }))}
              >
                <Plus color={theme.colors.text} size={16} />
              </TouchableOpacity>
            </View>
          </View>
        </Card>

        {/* Amenities */}
        <Card style={styles.section}>
          <Text style={styles.sectionTitle}>Amenities</Text>
          <View style={styles.amenitiesGrid}>
            {AMENITIES_LIST.map((amenity) => (
              <TouchableOpacity
                key={amenity.label}
                style={[
                  styles.amenityChip,
                  property.amenities?.includes(amenity.label) && styles.amenityChipActive,
                ]}
                onPress={() => toggleAmenity(amenity.label)}
              >
                <Text style={styles.amenityIcon}>{amenity.icon}</Text>
                <Text
                  style={[
                    styles.amenityLabel,
                    property.amenities?.includes(amenity.label) && styles.amenityLabelActive,
                  ]}
                >
                  {amenity.label}
                </Text>
                {property.amenities?.includes(amenity.label) && (
                  <Check color="#fff" size={12} style={styles.amenityCheck} />
                )}
              </TouchableOpacity>
            ))}
          </View>
        </Card>

        {/* Highlights */}
        <Card style={styles.section}>
          <Text style={styles.sectionTitle}>Highlights</Text>
          <Text style={styles.sectionSubtitle}>Add key selling points for your property</Text>
          
          <View style={styles.highlightInputRow}>
            <Input
              placeholder="e.g. Sea view from balcony"
              value={newHighlight}
              onChangeText={setNewHighlight}
              style={[styles.input, { flex: 1 }]}
            />
            <TouchableOpacity style={styles.addHighlightButton} onPress={addHighlight}>
              <Plus color="#fff" size={18} />
            </TouchableOpacity>
          </View>

          <View style={styles.highlightsList}>
            {property.highlights?.map((highlight, index) => (
              <View key={index} style={styles.highlightItem}>
                <Star color={theme.colors.primary} size={14} />
                <Text style={styles.highlightText}>{highlight}</Text>
                <TouchableOpacity onPress={() => removeHighlight(index)}>
                  <X color={theme.colors.muted} size={14} />
                </TouchableOpacity>
              </View>
            ))}
          </View>
        </Card>

        {/* Bottom spacing */}
        <View style={{ height: 100 }} />
      </ScrollView>

      {/* Submit Button */}
      <View style={styles.submitContainer}>
        <Button
          label={isNew ? 'Create Property' : 'Save Changes'}
          onPress={handleSave}
          loading={saving}
          style={styles.submitButton}
        />
      </View>

      {/* Neighborhood Modal */}
      <Modal visible={showNeighborhoodModal} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Select Neighborhood</Text>
              <TouchableOpacity onPress={() => setShowNeighborhoodModal(false)}>
                <X color={theme.colors.text} size={24} />
              </TouchableOpacity>
            </View>
            <FlatList
              data={NEIGHBORHOODS}
              keyExtractor={(item) => item}
              renderItem={({ item }) => (
                <TouchableOpacity
                  style={styles.modalItem}
                  onPress={() => {
                    setProperty((p) => ({ ...p, neighborhood: item }));
                    setShowNeighborhoodModal(false);
                  }}
                >
                  <Text style={styles.modalItemText}>{item}</Text>
                  {property.neighborhood === item && (
                    <Check color={theme.colors.primary} size={18} />
                  )}
                </TouchableOpacity>
              )}
            />
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.bg,
  },
  loadingContainer: {
    flex: 1,
    backgroundColor: theme.colors.bg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  loadingText: {
    color: theme.colors.muted,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 60,
    paddingHorizontal: 16,
    paddingBottom: 16,
    backgroundColor: theme.colors.bg,
  },
  backButton: {
    padding: 8,
  },
  backText: {
    fontSize: 14,
    color: theme.colors.primary,
    fontWeight: theme.font.bold,
  },
  title: {
    fontSize: 18,
    fontWeight: theme.font.black,
    color: theme.colors.text,
  },
  headerRight: {
    width: 60,
  },
  section: {
    marginHorizontal: 16,
    marginBottom: 16,
    padding: 16,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: theme.font.bold,
    color: theme.colors.text,
    marginBottom: 4,
  },
  sectionSubtitle: {
    fontSize: 12,
    color: theme.colors.muted,
    marginBottom: 12,
  },
  label: {
    fontSize: 11,
    fontWeight: theme.font.bold,
    color: theme.colors.muted,
    textTransform: 'uppercase',
    letterSpacing: 1,
    marginTop: 12,
    marginBottom: 6,
  },
  input: {
    marginBottom: 4,
  },
  selectInput: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  selectValue: {
    fontSize: 14,
    color: theme.colors.text,
  },
  selectPlaceholder: {
    fontSize: 14,
    color: theme.colors.muted,
  },
  imageScroll: {
    marginTop: 8,
  },
  addImageButton: {
    width: 100,
    height: 100,
    borderRadius: theme.radius.md,
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderStyle: 'dashed',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  addImageText: {
    fontSize: 11,
    color: theme.colors.muted,
    marginTop: 4,
  },
  imagePreview: {
    width: 100,
    height: 100,
    borderRadius: theme.radius.md,
    marginRight: 12,
    position: 'relative',
  },
  image: {
    width: '100%',
    height: '100%',
    borderRadius: theme.radius.md,
  },
  removeImageButton: {
    position: 'absolute',
    top: 6,
    right: 6,
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: 'rgba(0,0,0,0.6)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  typeScroll: {
    marginTop: 8,
  },
  typeChip: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: theme.radius.full,
    backgroundColor: theme.colors.card,
    borderWidth: 1,
    borderColor: theme.colors.border,
    marginRight: 8,
  },
  typeChipActive: {
    backgroundColor: theme.colors.primary,
    borderColor: theme.colors.primary,
  },
  typeChipText: {
    fontSize: 12,
    fontWeight: theme.font.bold,
    color: theme.colors.text,
  },
  typeChipTextActive: {
    color: '#fff',
  },
  stepperRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border,
  },
  stepperItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  stepperLabel: {
    fontSize: 14,
    fontWeight: theme.font.medium,
    color: theme.colors.text,
  },
  stepperControls: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
  },
  stepperButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: theme.colors.card,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  stepperValue: {
    fontSize: 16,
    fontWeight: theme.font.bold,
    color: theme.colors.text,
    minWidth: 24,
    textAlign: 'center',
  },
  amenitiesGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 8,
  },
  amenityChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: theme.radius.md,
    backgroundColor: theme.colors.card,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  amenityChipActive: {
    backgroundColor: theme.colors.primary,
    borderColor: theme.colors.primary,
  },
  amenityIcon: {
    fontSize: 14,
  },
  amenityLabel: {
    fontSize: 12,
    fontWeight: theme.font.medium,
    color: theme.colors.text,
  },
  amenityLabelActive: {
    color: '#fff',
  },
  amenityCheck: {
    marginLeft: 4,
  },
  highlightInputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 8,
  },
  addHighlightButton: {
    width: 44,
    height: 44,
    borderRadius: theme.radius.md,
    backgroundColor: theme.colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  highlightsList: {
    marginTop: 12,
    gap: 8,
  },
  highlightItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 10,
    backgroundColor: theme.colors.card,
    borderRadius: theme.radius.sm,
  },
  highlightText: {
    flex: 1,
    fontSize: 13,
    color: theme.colors.text,
  },
  submitContainer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    padding: 16,
    paddingBottom: 32,
    backgroundColor: theme.colors.bg,
    borderTopWidth: 1,
    borderTopColor: theme.colors.border,
  },
  submitButton: {
    width: '100%',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: theme.colors.surface,
    borderTopLeftRadius: theme.radius.xl,
    borderTopRightRadius: theme.radius.xl,
    maxHeight: '60%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border,
  },
  modalTitle: {
    fontSize: 16,
    fontWeight: theme.font.bold,
    color: theme.colors.text,
  },
  modalItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 16,
    paddingHorizontal: 20,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border,
  },
  modalItemText: {
    fontSize: 14,
    color: theme.colors.text,
  },
});
