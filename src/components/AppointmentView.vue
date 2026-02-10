<template>
  <div class="appointment-view">
    <div class="header" @click="goToAdmin">
      <h1>
        MSW Appointment Management System
      </h1>
      <p class="admin-hint">Click to access Admin Panel</p>
    </div>

    <!-- Date Navigation -->
    <div class="date-navigation">
      <Button
        label="Previous Day"
        icon="pi pi-chevron-left"
        @click="store.goToPreviousDay()"
        class="p-button-outlined"
      />

      <div class="calendar-container">
        <DatePicker
          v-model="calendarDate"
          @date-select="onDateSelect"
          :inline="true"
          dateFormat="yy-mm-dd"
          :disabledDates="disabledDates"
        />
      </div>

      <Button
        label="Next Day"
        icon="pi pi-chevron-right"
        iconPos="right"
        @click="store.goToNextDay()"
        class="p-button-outlined"
      />

      <Button
        icon="pi pi-search"
        @click="openSearchModal"
        class="p-button-outlined search-button"
        v-tooltip.top="'Search appointments'"
      />
    </div>

    <div class="selected-date">
      <h2>
        <span class="date-label">Appointments for</span>
        <span class="date-value">{{ formattedSelectedDate }}</span>
      </h2>
    </div>

    <!-- Loading Indicator -->
    <div v-if="store.loading" class="loading">
      <ProgressSpinner />
    </div>

    <!-- Appointments Table -->
    <div v-else-if="store.appointments.length > 0" class="appointments-table">
      <!-- Reset Filters Button -->
      <div class="filter-controls">
        <Button
          icon="pi pi-filter-slash"
          label="Reset Filters"
          @click="resetFilters"
          severity="secondary"
          size="small"
          :disabled="!hasActiveFilters"
          class="reset-filters-button"
          v-tooltip.top="hasActiveFilters ? 'Clear all filters' : 'No active filters'"
        />
      </div>
      <DataTable
        :value="filteredAppointments"
        dataKey="id"
        :scrollable="true"
        scrollHeight="600px"
        class="p-datatable-sm"
        :rowClass="getRowClass"
        filterDisplay="row"
        sortMode="multiple"
      >
        <Column field="time" header="Time" :style="{ width: '90px' }" frozen sortable :showFilterMenu="false">
          <template #body="slotProps">
            <span class="readonly-field">{{ slotProps.data.time || '--' }}</span>
          </template>
          <template #filter>
            <Select
              :key="`time_${filterKey}`"
              v-model="filters.time.value"
              @change="applyFilterSnapshot()"
              :options="uniqueTimeValues"
              placeholder="All"
              class="p-column-filter"
              :showClear="true"
              @click.stop
            />
          </template>
        </Column>

        <Column field="service" header="Service" :style="{ width: '140px' }" sortable :showFilterMenu="false">
          <template #body="slotProps">
            <span class="readonly-field">{{ slotProps.data.service || '--' }}</span>
          </template>
          <template #filter>
            <Select
              :key="`service_${filterKey}`"
              v-model="filters.service.value"
              @change="applyFilterSnapshot()"
              :options="uniqueServiceValues"
              placeholder="All"
              class="p-column-filter"
              :showClear="true"
              @click.stop
            />
          </template>
        </Column>

        <Column field="pt_name_1" header="Pt Name 1" :style="{ width: '200px' }" sortable :showFilterMenu="false">
          <template #body="slotProps">
            <InputText
              v-model="slotProps.data.pt_name_1"
              class="editable-input"
              :disabled="!isEditableByCurrentUser(slotProps.data)"
              @input="markAsEdited(slotProps.data.id)"
              @focus="handleFieldFocus(slotProps.data.id, 'pt_name_1')"
              @blur="handleFieldBlur(slotProps.data.id, 'pt_name_1')"
              @click.stop
            />
          </template>
          <template #filter>
            <Select
              v-if="showFilters"
              :key="`pt_name_1_${filterKey}`"
              v-model="filters.pt_name_1.value"
              @change="applyFilterSnapshot()"
              :options="uniquePtName1Values"
              placeholder="All"
              class="p-column-filter"
              :showClear="true"
              filter
              :filterPlaceholder="'Search...'"
              @click.stop
            >
              <template #value="slotProps">
                <span v-if="slotProps.value === ''" class="empty-option">(Empty)</span>
                <span v-else>{{ slotProps.value || 'All' }}</span>
              </template>
              <template #option="slotProps">
                <span v-if="slotProps.option === ''" class="empty-option">(Empty)</span>
                <span v-else>{{ slotProps.option }}</span>
              </template>
            </Select>
          </template>
        </Column>

        <Column field="id_1" header="ID 1" :style="{ width: '160px' }" sortable :showFilterMenu="false">
          <template #body="slotProps">
            <input
              type="text"
              :value="slotProps.data.id_1"
              @input="(e) => handleIdInput(slotProps.data, 'id_1', e)"
              @focus="handleFieldFocus(slotProps.data.id, 'id_1')"
              @blur="handleFieldBlur(slotProps.data.id, 'id_1')"
              @click.stop
              class="p-inputtext p-component editable-input"
              :class="{ 'p-invalid': fieldErrors[`${slotProps.data.id}_id_1`] }"
              :disabled="!isEditableByCurrentUser(slotProps.data)"
              v-tooltip.top="fieldErrors[`${slotProps.data.id}_id_1`] ? 'ID format: Maximum 2 letters (A-Z) + 3 digits (0-9)' : ''"
            />
          </template>
          <template #filter>
            <Select
              :key="`id_1_${filterKey}`"
              v-model="filters.id_1.value"
              @change="applyFilterSnapshot()"
              :options="uniqueId1Values"
              placeholder="All"
              class="p-column-filter"
              :showClear="true"
              filter
              :filterPlaceholder="'Search...'"
              @click.stop
            >
              <template #value="slotProps">
                <span v-if="slotProps.value === ''" class="empty-option">(Empty)</span>
                <span v-else>{{ slotProps.value || 'All' }}</span>
              </template>
              <template #option="slotProps">
                <span v-if="slotProps.option === ''" class="empty-option">(Empty)</span>
                <span v-else>{{ slotProps.option }}</span>
              </template>
            </Select>
          </template>
        </Column>

        <Column field="phone_1" header="Phone 1" :style="{ width: '160px' }" sortable :showFilterMenu="false">
          <template #body="slotProps">
            <input
              type="text"
              :value="slotProps.data.phone_1"
              @input="(e) => handlePhoneInput(slotProps.data, 'phone_1', e)"
              @focus="handleFieldFocus(slotProps.data.id, 'phone_1')"
              @blur="handleFieldBlur(slotProps.data.id, 'phone_1')"
              @click.stop
              class="p-inputtext p-component editable-input"
              :class="{ 'p-invalid': fieldErrors[`${slotProps.data.id}_phone_1`] }"
              :disabled="!isEditableByCurrentUser(slotProps.data)"
              v-tooltip.top="fieldErrors[`${slotProps.data.id}_phone_1`] ? 'Phone format: Maximum 4 digits (0-9)' : ''"
            />
          </template>
          <template #filter>
            <Select
              :key="`phone_1_${filterKey}`"
              v-model="filters.phone_1.value"
              @change="applyFilterSnapshot()"
              :options="uniquePhone1Values"
              placeholder="All"
              class="p-column-filter"
              :showClear="true"
              filter
              :filterPlaceholder="'Search...'"
              @click.stop
            >
              <template #value="slotProps">
                <span v-if="slotProps.value === ''" class="empty-option">(Empty)</span>
                <span v-else>{{ slotProps.value || 'All' }}</span>
              </template>
              <template #option="slotProps">
                <span v-if="slotProps.option === ''" class="empty-option">(Empty)</span>
                <span v-else>{{ slotProps.option }}</span>
              </template>
            </Select>
          </template>
        </Column>

        <Column field="pt_name_2" header="Pt Name 2" :style="{ width: '200px' }" sortable :showFilterMenu="false">
          <template #body="slotProps">
            <InputText
              v-model="slotProps.data.pt_name_2"
              class="editable-input"
              :disabled="!isEditableByCurrentUser(slotProps.data)"
              @input="markAsEdited(slotProps.data.id)"
              @focus="handleFieldFocus(slotProps.data.id, 'pt_name_2')"
              @blur="handleFieldBlur(slotProps.data.id, 'pt_name_2')"
              @click.stop
            />
          </template>
          <template #filter>
            <Select
              :key="`pt_name_2_${filterKey}`"
              v-model="filters.pt_name_2.value"
              @change="applyFilterSnapshot()"
              :options="uniquePtName2Values"
              placeholder="All"
              class="p-column-filter"
              :showClear="true"
              filter
              :filterPlaceholder="'Search...'"
              @click.stop
            >
              <template #value="slotProps">
                <span v-if="slotProps.value === ''" class="empty-option">(Empty)</span>
                <span v-else>{{ slotProps.value || 'All' }}</span>
              </template>
              <template #option="slotProps">
                <span v-if="slotProps.option === ''" class="empty-option">(Empty)</span>
                <span v-else>{{ slotProps.option }}</span>
              </template>
            </Select>
          </template>
        </Column>

        <Column field="id_2" header="ID 2" :style="{ width: '160px' }" sortable :showFilterMenu="false">
          <template #body="slotProps">
            <input
              type="text"
              :value="slotProps.data.id_2"
              @input="(e) => handleIdInput(slotProps.data, 'id_2', e)"
              @focus="handleFieldFocus(slotProps.data.id, 'id_2')"
              @blur="handleFieldBlur(slotProps.data.id, 'id_2')"
              @click.stop
              class="p-inputtext p-component editable-input"
              :class="{ 'p-invalid': fieldErrors[`${slotProps.data.id}_id_2`] }"
              :disabled="!isEditableByCurrentUser(slotProps.data)"
              v-tooltip.top="fieldErrors[`${slotProps.data.id}_id_2`] ? 'ID format: Maximum 2 letters (A-Z) + 3 digits (0-9)' : ''"
            />
          </template>
          <template #filter>
            <Select
              :key="`id_2_${filterKey}`"
              v-model="filters.id_2.value"
              @change="applyFilterSnapshot()"
              :options="uniqueId2Values"
              placeholder="All"
              class="p-column-filter"
              :showClear="true"
              filter
              :filterPlaceholder="'Search...'"
              @click.stop
            >
              <template #value="slotProps">
                <span v-if="slotProps.value === ''" class="empty-option">(Empty)</span>
                <span v-else>{{ slotProps.value || 'All' }}</span>
              </template>
              <template #option="slotProps">
                <span v-if="slotProps.option === ''" class="empty-option">(Empty)</span>
                <span v-else>{{ slotProps.option }}</span>
              </template>
            </Select>
          </template>
        </Column>

        <Column field="phone_2" header="Phone 2" :style="{ width: '160px' }" sortable :showFilterMenu="false">
          <template #body="slotProps">
            <input
              type="text"
              :value="slotProps.data.phone_2"
              @input="(e) => handlePhoneInput(slotProps.data, 'phone_2', e)"
              @focus="handleFieldFocus(slotProps.data.id, 'phone_2')"
              @blur="handleFieldBlur(slotProps.data.id, 'phone_2')"
              @click.stop
              class="p-inputtext p-component editable-input"
              :class="{ 'p-invalid': fieldErrors[`${slotProps.data.id}_phone_2`] }"
              :disabled="!isEditableByCurrentUser(slotProps.data)"
              v-tooltip.top="fieldErrors[`${slotProps.data.id}_phone_2`] ? 'Phone format: Maximum 4 digits (0-9)' : ''"
            />
          </template>
          <template #filter>
            <Select
              :key="`phone_2_${filterKey}`"
              v-model="filters.phone_2.value"
              @change="applyFilterSnapshot()"
              :options="uniquePhone2Values"
              placeholder="All"
              class="p-column-filter"
              :showClear="true"
              filter
              :filterPlaceholder="'Search...'"
              @click.stop
            >
              <template #value="slotProps">
                <span v-if="slotProps.value === ''" class="empty-option">(Empty)</span>
                <span v-else>{{ slotProps.value || 'All' }}</span>
              </template>
              <template #option="slotProps">
                <span v-if="slotProps.option === ''" class="empty-option">(Empty)</span>
                <span v-else>{{ slotProps.option }}</span>
              </template>
            </Select>
          </template>
        </Column>

        <Column field="remarks" header="Remarks" :style="{ width: '280px' }" sortable :showFilterMenu="false">
          <template #body="slotProps">
            <Textarea
              v-model="slotProps.data.remarks"
              rows="2"
              class="editable-input"
              :disabled="!isEditableByCurrentUser(slotProps.data)"
              @input="markAsEdited(slotProps.data.id)"
              @focus="handleFieldFocus(slotProps.data.id, 'remarks')"
              @blur="handleFieldBlur(slotProps.data.id, 'remarks')"
              @click.stop
            />
          </template>
          <template #filter>
            <InputText
              v-model="filters.remarks.value"
              type="text"
              @input="applyFilterSnapshot()"
              placeholder="Filter"
              class="p-column-filter"
            />
          </template>
        </Column>

        <Column field="last_edit" header="Last Edit" :style="{ width: '180px' }" sortable :showFilterMenu="false">
          <template #body="slotProps">
            <span class="readonly-field">{{ slotProps.data.last_edit || '--' }}</span>
          </template>
          <template #filter>
            <Select
              :key="`last_edit_${filterKey}`"
              v-model="filters.last_edit.value"
              @change="applyFilterSnapshot()"
              :options="uniqueLastEditValues"
              placeholder="All"
              class="p-column-filter"
              :showClear="true"
              filter
              :filterPlaceholder="'Search...'"
              @click.stop
            >
              <template #value="slotProps">
                <span v-if="slotProps.value === ''" class="empty-option">(Empty)</span>
                <span v-else>{{ slotProps.value || 'All' }}</span>
              </template>
              <template #option="slotProps">
                <span v-if="slotProps.option === ''" class="empty-option">(Empty)</span>
                <span v-else>{{ slotProps.option }}</span>
              </template>
            </Select>
          </template>
        </Column>

        <Column header="Actions" :style="{ width: '180px' }" frozen alignFrozen="right" :showFilterMenu="false">
          <template #body="slotProps">
            <!-- Book button - shown when not booked by anyone -->
            <Button
              v-if="!slotProps.data.booked_by"
              label="Book"
              icon="pi pi-lock"
              @click.stop.prevent="bookAppointment(slotProps.data)"
              :loading="bookingIds.has(slotProps.data.id)"
              size="small"
              class="p-button-info"
            />

            <!-- Save and Cancel buttons - shown when booked by current user -->
            <div v-else-if="isEditableByCurrentUser(slotProps.data)" class="action-buttons">
              <Button
                label="Save"
                icon="pi pi-save"
                @click.stop.prevent="saveAppointment(slotProps.data)"
                :loading="savingIds.has(slotProps.data.id)"
                size="small"
                class="p-button-success"
              />
              <Button
                label="Cancel"
                icon="pi pi-times"
                @click.stop.prevent="cancelBooking(slotProps.data)"
                :loading="cancelingIds.has(slotProps.data.id)"
                size="small"
                class="p-button-secondary"
              />
            </div>

            <!-- Locked indicator - shown when booked by another user -->
            <div v-else class="locked-indicator">
              <i class="pi pi-lock" style="color: #ef4444;"></i>
              <span class="locked-text">Locked</span>
            </div>
          </template>
          <template #filter>
            <Button
              label="Export"
              icon="pi pi-download"
              @click.stop.prevent="exportToExcel"
              size="small"
              class="p-button-success export-button"
            />
          </template>
        </Column>
      </DataTable>
    </div>

    <!-- No Data Message -->
    <div v-else class="no-data">
      <Message severity="info" :closable="false">
        No appointments found for this date.
      </Message>
    </div>

    <!-- Search Modal -->
    <Dialog
      v-model:visible="showSearchModal"
      header="Search Appointments"
      :modal="true"
      :closable="true"
      @hide="closeSearchModal"
      class="search-dialog"
      :style="{ width: '600px' }"
    >
      <div class="search-modal-content">
        <div class="search-input-container">
          <InputText
            v-model="searchQuery"
            placeholder="Enter patient name, ID, or phone number..."
            class="search-input"
            autofocus
          />
        </div>

        <div v-if="searchLoading" class="search-loading">
          <ProgressSpinner style="width: 30px; height: 30px" />
          <span>Searching...</span>
        </div>

        <div v-else-if="searchQuery && searchResults.length === 0" class="search-no-results">
          <i class="pi pi-info-circle"></i>
          <span>No appointments found matching "{{ searchQuery }}"</span>
        </div>

        <div v-else-if="searchResults.length > 0" class="search-results">
          <div class="search-results-header">
            Found {{ searchResults.length }} appointment(s)
          </div>
          <div class="search-results-list">
            <div
              v-for="appointment in searchResults"
              :key="`${appointment.date}_${appointment.id}`"
              class="search-result-item"
              @click="selectAppointmentFromSearch(appointment)"
            >
              <div class="result-date">
                <i class="pi pi-calendar"></i>
                {{ dayjs(appointment.date).format('MMMM D, YYYY (ddd)') }}
              </div>
              <div class="result-time">
                <i class="pi pi-clock"></i>
                {{ appointment.time || '--' }}
              </div>
              <div class="result-service">
                {{ appointment.service || '--' }}
              </div>
              <div class="result-details">
                <div v-if="appointment.pt_name_1" class="result-field">
                  <strong>Patient 1:</strong> {{ appointment.pt_name_1 }}
                  <span v-if="appointment.id_1"> ({{ appointment.id_1 }})</span>
                  <span v-if="appointment.phone_1"> - {{ appointment.phone_1 }}</span>
                </div>
                <div v-if="appointment.pt_name_2" class="result-field">
                  <strong>Patient 2:</strong> {{ appointment.pt_name_2 }}
                  <span v-if="appointment.id_2"> ({{ appointment.id_2 }})</span>
                  <span v-if="appointment.phone_2"> - {{ appointment.phone_2 }}</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div v-else class="search-hint">
          <i class="pi pi-search"></i>
          <span>Start typing to search for appointments...</span>
        </div>
      </div>
    </Dialog>
  </div>
</template>

<script setup>
import { ref, computed, watch, onMounted, onUnmounted, nextTick } from 'vue';
import { useRouter } from 'vue-router';
import { useAppointmentStore } from '../stores/appointmentStore';
import dayjs from 'dayjs';
import Button from 'primevue/button';
import DatePicker from 'primevue/datepicker';
import DataTable from 'primevue/datatable';
import Column from 'primevue/column';
import InputText from 'primevue/inputtext';
import Textarea from 'primevue/textarea';
import ProgressSpinner from 'primevue/progressspinner';
import Message from 'primevue/message';
import Select from 'primevue/select';
import Dialog from 'primevue/dialog';
import { useToast } from 'primevue/usetoast';
import { FilterMatchMode } from '@primevue/core/api';
import { formatIdField, formatPhoneField } from '../utils/fieldFormatters';
import { collection, getDocs } from 'firebase/firestore';
import { db } from '../firebase';
import * as XLSX from 'xlsx';

// Tooltip directive is registered globally in main.js

const router = useRouter();
const store = useAppointmentStore();
const toast = useToast();

// Calendar date (needs to be a Date object for PrimeVue DatePicker)
const calendarDate = ref(new Date());

// Track edited, saving, booking, and canceling appointments
const editedIds = ref(new Set());
const savingIds = ref(new Set());
const bookingIds = ref(new Set());
const cancelingIds = ref(new Set());

// Store original values when booking (for cancel functionality)
const originalValues = ref(new Map());

// Track currently focused field to prevent updates during typing
const focusedField = ref(null); // Format: "appointmentId_fieldName"

// Track last activity time for each appointment (for smart auto-unlock)
const lastActivityTime = ref(new Map()); // appointmentId -> timestamp

// Track fields with format errors for tooltip display
const fieldErrors = ref({});

// Track which appointment IDs should be visible based on filter snapshot
const visibleAppointmentIds = ref(new Set());
// Track whether any filters are active
const hasActiveFilters = ref(false);
// Store saved filter state to restore after date change
const savedFilterState = ref(null);
// Key to force re-render of filter dropdowns
const filterKey = ref(0);
// Flag to force re-render by hiding/showing filters
const showFilters = ref(true);

// Initialize filters for DataTable
const filters = ref({
  time: { value: null, matchMode: FilterMatchMode.EQUALS },
  service: { value: null, matchMode: FilterMatchMode.EQUALS },
  pt_name_1: { value: null, matchMode: 'customEquals' },
  id_1: { value: null, matchMode: 'customEquals' },
  phone_1: { value: null, matchMode: 'customEquals' },
  pt_name_2: { value: null, matchMode: 'customEquals' },
  id_2: { value: null, matchMode: 'customEquals' },
  phone_2: { value: null, matchMode: 'customEquals' },
  remarks: { value: null, matchMode: FilterMatchMode.CONTAINS },
  last_edit: { value: null, matchMode: 'customEquals' }
});

// Public holidays and disabled dates
const publicHolidays = ref([]);
const disabledDates = ref([]);

// Search modal state
const showSearchModal = ref(false);
const searchQuery = ref('');
const searchResults = ref([]);
const searchLoading = ref(false);
// Flag to indicate we're navigating from search (to skip filter restoration)
const navigatingFromSearch = ref(false);
// Store appointment data to filter after search navigation
const searchAppointmentToFilter = ref(null);

// Computed formatted date
const formattedSelectedDate = computed(() => {
  return dayjs(store.selectedDate).format('dddd, MMMM D, YYYY');
});

// Computed filtered appointments - only filters based on snapshot
const filteredAppointments = computed(() => {
  // If no filters are active, show all appointments
  if (!hasActiveFilters.value) {
    return store.appointments;
  }

  // Otherwise, only show appointments that were visible when filter was applied
  return store.appointments.filter(apt => visibleAppointmentIds.value.has(apt.id));
});

// Apply filters and create a snapshot of visible appointments
const applyFilterSnapshot = () => {
  // Check if any filters are active
  const anyFilterActive =
    (filters.value.time.value !== null && filters.value.time.value !== undefined) ||
    (filters.value.service.value !== null && filters.value.service.value !== undefined) ||
    (filters.value.pt_name_1.value !== null && filters.value.pt_name_1.value !== undefined) ||
    (filters.value.id_1.value !== null && filters.value.id_1.value !== undefined) ||
    (filters.value.phone_1.value !== null && filters.value.phone_1.value !== undefined) ||
    (filters.value.pt_name_2.value !== null && filters.value.pt_name_2.value !== undefined) ||
    (filters.value.id_2.value !== null && filters.value.id_2.value !== undefined) ||
    (filters.value.phone_2.value !== null && filters.value.phone_2.value !== undefined) ||
    (filters.value.remarks.value !== null && filters.value.remarks.value !== undefined && filters.value.remarks.value !== '') ||
    (filters.value.last_edit.value !== null && filters.value.last_edit.value !== undefined);

  hasActiveFilters.value = anyFilterActive;

  // If no filters are active, clear the snapshot and show all
  if (!anyFilterActive) {
    visibleAppointmentIds.value.clear();
    return;
  }

  const filtered = store.appointments.filter(appointment => {
    // Check time filter
    if (filters.value.time.value !== null && filters.value.time.value !== undefined) {
      if (appointment.time !== filters.value.time.value) return false;
    }

    // Check service filter
    if (filters.value.service.value !== null && filters.value.service.value !== undefined) {
      if (appointment.service !== filters.value.service.value) return false;
    }

    // Check pt_name_1 filter
    if (filters.value.pt_name_1.value !== null && filters.value.pt_name_1.value !== undefined) {
      const value = appointment.pt_name_1;
      const filterValue = filters.value.pt_name_1.value;
      if (filterValue === '') {
        if (value && value.trim() !== '') return false;
      } else {
        if (value !== filterValue) return false;
      }
    }

    // Check id_1 filter
    if (filters.value.id_1.value !== null && filters.value.id_1.value !== undefined) {
      const value = appointment.id_1;
      const filterValue = filters.value.id_1.value;
      if (filterValue === '') {
        if (value && value.trim() !== '') return false;
      } else {
        if (value !== filterValue) return false;
      }
    }

    // Check phone_1 filter
    if (filters.value.phone_1.value !== null && filters.value.phone_1.value !== undefined) {
      const value = appointment.phone_1;
      const filterValue = filters.value.phone_1.value;
      if (filterValue === '') {
        if (value && value.trim() !== '') return false;
      } else {
        if (value !== filterValue) return false;
      }
    }

    // Check pt_name_2 filter
    if (filters.value.pt_name_2.value !== null && filters.value.pt_name_2.value !== undefined) {
      const value = appointment.pt_name_2;
      const filterValue = filters.value.pt_name_2.value;
      if (filterValue === '') {
        if (value && value.trim() !== '') return false;
      } else {
        if (value !== filterValue) return false;
      }
    }

    // Check id_2 filter
    if (filters.value.id_2.value !== null && filters.value.id_2.value !== undefined) {
      const value = appointment.id_2;
      const filterValue = filters.value.id_2.value;
      if (filterValue === '') {
        if (value && value.trim() !== '') return false;
      } else {
        if (value !== filterValue) return false;
      }
    }

    // Check phone_2 filter
    if (filters.value.phone_2.value !== null && filters.value.phone_2.value !== undefined) {
      const value = appointment.phone_2;
      const filterValue = filters.value.phone_2.value;
      if (filterValue === '') {
        if (value && value.trim() !== '') return false;
      } else {
        if (value !== filterValue) return false;
      }
    }

    // Check remarks filter (contains)
    if (filters.value.remarks.value !== null && filters.value.remarks.value !== undefined && filters.value.remarks.value !== '') {
      const value = appointment.remarks || '';
      const filterValue = filters.value.remarks.value;
      if (!value.toLowerCase().includes(filterValue.toLowerCase())) return false;
    }

    // Check last_edit filter
    if (filters.value.last_edit.value !== null && filters.value.last_edit.value !== undefined) {
      const value = appointment.last_edit;
      const filterValue = filters.value.last_edit.value;
      if (filterValue === '') {
        if (value && value.trim() !== '') return false;
      } else {
        if (value !== filterValue) return false;
      }
    }

    return true;
  });

  // Update the visible IDs set
  visibleAppointmentIds.value = new Set(filtered.map(apt => apt.id));
};

// Reset all filters
const resetFilters = () => {
  // Clear all filter values
  filters.value.time.value = null;
  filters.value.service.value = null;
  filters.value.pt_name_1.value = null;
  filters.value.id_1.value = null;
  filters.value.phone_1.value = null;
  filters.value.pt_name_2.value = null;
  filters.value.id_2.value = null;
  filters.value.phone_2.value = null;
  filters.value.remarks.value = null;
  filters.value.last_edit.value = null;

  // Clear the filter snapshot
  hasActiveFilters.value = false;
  visibleAppointmentIds.value.clear();

  // Show success message
  toast.add({
    severity: 'info',
    summary: 'Filters Cleared',
    detail: 'All filters have been reset',
    life: 2000
  });
};

// Get unique time values for dropdown filter
const uniqueTimeValues = computed(() => {
  const times = store.appointments
    .map(apt => apt.time)
    .filter(time => time && time !== '--');
  return [...new Set(times)].sort();
});

// Get unique service values for dropdown filter
const uniqueServiceValues = computed(() => {
  const services = store.appointments
    .map(apt => apt.service)
    .filter(service => service && service !== '--');
  return [...new Set(services)].sort();
});

// Get unique patient name 1 values for dropdown filter
const uniquePtName1Values = computed(() => {
  const names = store.appointments
    .map(apt => apt.pt_name_1)
    .filter(name => name && name.trim() !== '');
  return ['', ...new Set(names)].sort((a, b) => {
    if (a === '') return -1;
    if (b === '') return 1;
    return a.localeCompare(b);
  });
});

// Get unique ID 1 values for dropdown filter
const uniqueId1Values = computed(() => {
  const ids = store.appointments
    .map(apt => apt.id_1)
    .filter(id => id && id.trim() !== '');
  return ['', ...new Set(ids)].sort((a, b) => {
    if (a === '') return -1;
    if (b === '') return 1;
    return a.localeCompare(b);
  });
});

// Get unique phone 1 values for dropdown filter
const uniquePhone1Values = computed(() => {
  const phones = store.appointments
    .map(apt => apt.phone_1)
    .filter(phone => phone && phone.trim() !== '');
  return ['', ...new Set(phones)].sort((a, b) => {
    if (a === '') return -1;
    if (b === '') return 1;
    return a.localeCompare(b);
  });
});

// Get unique patient name 2 values for dropdown filter
const uniquePtName2Values = computed(() => {
  const names = store.appointments
    .map(apt => apt.pt_name_2)
    .filter(name => name && name.trim() !== '');
  return ['', ...new Set(names)].sort((a, b) => {
    if (a === '') return -1;
    if (b === '') return 1;
    return a.localeCompare(b);
  });
});

// Get unique ID 2 values for dropdown filter
const uniqueId2Values = computed(() => {
  const ids = store.appointments
    .map(apt => apt.id_2)
    .filter(id => id && id.trim() !== '');
  return ['', ...new Set(ids)].sort((a, b) => {
    if (a === '') return -1;
    if (b === '') return 1;
    return a.localeCompare(b);
  });
});

// Get unique phone 2 values for dropdown filter
const uniquePhone2Values = computed(() => {
  const phones = store.appointments
    .map(apt => apt.phone_2)
    .filter(phone => phone && phone.trim() !== '');
  return ['', ...new Set(phones)].sort((a, b) => {
    if (a === '') return -1;
    if (b === '') return 1;
    return a.localeCompare(b);
  });
});

// Get unique last edit values for dropdown filter
const uniqueLastEditValues = computed(() => {
  const lastEdits = store.appointments
    .map(apt => apt.last_edit)
    .filter(lastEdit => lastEdit && lastEdit.trim() !== '');
  return ['', ...new Set(lastEdits)].sort((a, b) => {
    if (a === '') return -1;
    if (b === '') return 1;
    return a.localeCompare(b);
  });
});

// Navigate to admin page
const goToAdmin = () => {
  router.push('/admin');
};

// Check if appointment is editable by current user
const isEditableByCurrentUser = (appointment) => {
  return appointment.booked_by === store.userId;
};

// Get row class based on timeslot for color coding
const getRowClass = (data) => {
  const classes = [];

  // Add saving indicator
  if (savingIds.value.has(data.id)) {
    classes.push('row-saving');
  }

  // Add booking indicator
  if (bookingIds.value.has(data.id)) {
    classes.push('row-booking');
  }

  // Add timeslot color
  if (data.time) {
    const timeHash = data.time.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0);
    const colorIndex = timeHash % 8; // 8 different color schemes
    classes.push(`timeslot-color-${colorIndex}`);
  }

  return classes.join(' ');
};

// Watch for store date changes and update calendar
watch(() => store.selectedDate, (newDate) => {
  calendarDate.value = dayjs(newDate).toDate();

  // Save current filter state before date changes
  savedFilterState.value = {
    time: filters.value.time.value,
    service: filters.value.service.value,
    pt_name_1: filters.value.pt_name_1.value,
    id_1: filters.value.id_1.value,
    phone_1: filters.value.phone_1.value,
    pt_name_2: filters.value.pt_name_2.value,
    id_2: filters.value.id_2.value,
    phone_2: filters.value.phone_2.value,
    remarks: filters.value.remarks.value,
    last_edit: filters.value.last_edit.value
  };
  console.log('Saved filter state:', savedFilterState.value);
});

// Watch for appointments changes and restore/reapply filters
watch(() => store.appointments, (newAppointments, oldAppointments) => {
  console.log('Appointments changed, new length:', newAppointments.length, 'old length:', oldAppointments?.length);
  console.log('Saved filter state exists?', !!savedFilterState.value);
  console.log('Navigating from search?', navigatingFromSearch.value);

  // Use nextTick to ensure all computed properties have updated
  nextTick(() => {
    // If navigating from search, apply search filters instead of restoring saved state
    if (navigatingFromSearch.value && searchAppointmentToFilter.value && newAppointments.length > 0) {
      console.log('Applying search filters...', searchAppointmentToFilter.value);

      // Clear all filters first
      filters.value.time.value = null;
      filters.value.service.value = null;
      filters.value.pt_name_1.value = null;
      filters.value.id_1.value = null;
      filters.value.phone_1.value = null;
      filters.value.pt_name_2.value = null;
      filters.value.id_2.value = null;
      filters.value.phone_2.value = null;
      filters.value.remarks.value = null;
      filters.value.last_edit.value = null;

      // Apply filters based on the appointment data
      const appointmentData = searchAppointmentToFilter.value;

      // Always filter by time if available
      if (appointmentData.time) {
        filters.value.time.value = appointmentData.time;
      }

      // Apply patient name filter (prefer pt_name_1 if available)
      if (appointmentData.pt_name_1 && appointmentData.pt_name_1.trim() !== '') {
        filters.value.pt_name_1.value = appointmentData.pt_name_1;
      } else if (appointmentData.pt_name_2 && appointmentData.pt_name_2.trim() !== '') {
        filters.value.pt_name_2.value = appointmentData.pt_name_2;
      }

      // Apply ID filter if available
      if (appointmentData.id_1 && appointmentData.id_1.trim() !== '') {
        filters.value.id_1.value = appointmentData.id_1;
      } else if (appointmentData.id_2 && appointmentData.id_2.trim() !== '') {
        filters.value.id_2.value = appointmentData.id_2;
      }

      // Apply phone filter if available
      if (appointmentData.phone_1 && appointmentData.phone_1.trim() !== '') {
        filters.value.phone_1.value = appointmentData.phone_1;
      } else if (appointmentData.phone_2 && appointmentData.phone_2.trim() !== '') {
        filters.value.phone_2.value = appointmentData.phone_2;
      }

      // Wait one tick to ensure filter dropdowns are updated
      nextTick(() => {
        // Apply the filter snapshot
        applyFilterSnapshot();
        console.log('Search filters applied');

        // Reset the flags
        navigatingFromSearch.value = false;
        searchAppointmentToFilter.value = null;
        savedFilterState.value = null;
      });

      return; // Skip the normal filter restoration logic
    }

    // Restore saved filter state if it exists
    if (savedFilterState.value) {
      console.log('Restoring filters from saved state...', savedFilterState.value);

      // Force re-render of filter dropdowns FIRST by incrementing key
      filterKey.value++;
      console.log('Incremented filterKey to:', filterKey.value, 'BEFORE restoring values');

      // Restore each filter, checking if the value exists in the new options
      // If not, reset to null (All) for dropdowns or empty string for text fields

      // Time filter
      if (savedFilterState.value.time !== null && savedFilterState.value.time !== undefined) {
        filters.value.time.value = uniqueTimeValues.value.includes(savedFilterState.value.time)
          ? savedFilterState.value.time
          : null;
      } else {
        filters.value.time.value = null;
      }

      // Service filter
      if (savedFilterState.value.service !== null && savedFilterState.value.service !== undefined) {
        filters.value.service.value = uniqueServiceValues.value.includes(savedFilterState.value.service)
          ? savedFilterState.value.service
          : null;
      } else {
        filters.value.service.value = null;
      }

      // Patient Name 1 filter (empty string '' is a valid filter value for "(Empty)")
      const savedPtName1 = savedFilterState.value.pt_name_1;
      console.log('Restoring pt_name_1:', savedPtName1, 'Type:', typeof savedPtName1);
      console.log('Available options:', uniquePtName1Values.value);
      if (savedPtName1 !== null && savedPtName1 !== undefined) {
        // Empty string is always in the options, so always restore it
        if (savedPtName1 === '' || uniquePtName1Values.value.includes(savedPtName1)) {
          filters.value.pt_name_1.value = savedPtName1;
          console.log('Restored pt_name_1 to:', savedPtName1);
        } else {
          filters.value.pt_name_1.value = null;
          console.log('Reset pt_name_1 to null (value not in options)');
        }
      } else {
        filters.value.pt_name_1.value = null;
        console.log('Reset pt_name_1 to null (was null/undefined)');
      }

      // ID 1 filter (empty string '' is a valid filter value for "(Empty)")
      const savedId1 = savedFilterState.value.id_1;
      if (savedId1 !== null && savedId1 !== undefined) {
        if (savedId1 === '' || uniqueId1Values.value.includes(savedId1)) {
          filters.value.id_1.value = savedId1;
        } else {
          filters.value.id_1.value = null;
        }
      } else {
        filters.value.id_1.value = null;
      }

      // Phone 1 filter (empty string '' is a valid filter value for "(Empty)")
      const savedPhone1 = savedFilterState.value.phone_1;
      if (savedPhone1 !== null && savedPhone1 !== undefined) {
        if (savedPhone1 === '' || uniquePhone1Values.value.includes(savedPhone1)) {
          filters.value.phone_1.value = savedPhone1;
        } else {
          filters.value.phone_1.value = null;
        }
      } else {
        filters.value.phone_1.value = null;
      }

      // Patient Name 2 filter (empty string '' is a valid filter value for "(Empty)")
      const savedPtName2 = savedFilterState.value.pt_name_2;
      if (savedPtName2 !== null && savedPtName2 !== undefined) {
        if (savedPtName2 === '' || uniquePtName2Values.value.includes(savedPtName2)) {
          filters.value.pt_name_2.value = savedPtName2;
        } else {
          filters.value.pt_name_2.value = null;
        }
      } else {
        filters.value.pt_name_2.value = null;
      }

      // ID 2 filter (empty string '' is a valid filter value for "(Empty)")
      const savedId2 = savedFilterState.value.id_2;
      if (savedId2 !== null && savedId2 !== undefined) {
        if (savedId2 === '' || uniqueId2Values.value.includes(savedId2)) {
          filters.value.id_2.value = savedId2;
        } else {
          filters.value.id_2.value = null;
        }
      } else {
        filters.value.id_2.value = null;
      }

      // Phone 2 filter (empty string '' is a valid filter value for "(Empty)")
      const savedPhone2 = savedFilterState.value.phone_2;
      if (savedPhone2 !== null && savedPhone2 !== undefined) {
        if (savedPhone2 === '' || uniquePhone2Values.value.includes(savedPhone2)) {
          filters.value.phone_2.value = savedPhone2;
        } else {
          filters.value.phone_2.value = null;
        }
      } else {
        filters.value.phone_2.value = null;
      }

      // Remarks filter (text field - always restore)
      filters.value.remarks.value = savedFilterState.value.remarks || '';

      // Last Edit filter (empty string '' is a valid filter value for "(Empty)")
      const savedLastEdit = savedFilterState.value.last_edit;
      if (savedLastEdit !== null && savedLastEdit !== undefined) {
        if (savedLastEdit === '' || uniqueLastEditValues.value.includes(savedLastEdit)) {
          filters.value.last_edit.value = savedLastEdit;
        } else {
          filters.value.last_edit.value = null;
        }
      } else {
        filters.value.last_edit.value = null;
      }

      console.log('Filter values after restoration:');
      console.log('  pt_name_1:', filters.value.pt_name_1.value, 'Type:', typeof filters.value.pt_name_1.value);
      console.log('  service:', filters.value.service.value);

      // Store the restored values temporarily
      const restoredValues = {
        time: filters.value.time.value,
        service: filters.value.service.value,
        pt_name_1: filters.value.pt_name_1.value,
        id_1: filters.value.id_1.value,
        phone_1: filters.value.phone_1.value,
        pt_name_2: filters.value.pt_name_2.value,
        id_2: filters.value.id_2.value,
        phone_2: filters.value.phone_2.value,
        remarks: filters.value.remarks.value,
        last_edit: filters.value.last_edit.value
      };

      // Clear saved state
      savedFilterState.value = null;

      // Reset all filters to null before hiding
      filters.value.time.value = null;
      filters.value.service.value = null;
      filters.value.pt_name_1.value = null;
      filters.value.id_1.value = null;
      filters.value.phone_1.value = null;
      filters.value.pt_name_2.value = null;
      filters.value.id_2.value = null;
      filters.value.phone_2.value = null;
      filters.value.remarks.value = null;
      filters.value.last_edit.value = null;

      // Force complete re-render of filter components by hiding and showing them
      showFilters.value = false;
      console.log('Hiding filters...');

      // Wait one tick, then show filters again
      nextTick(() => {
        showFilters.value = true;
        console.log('Showing filters again...');

        // Wait another tick, then restore the values
        nextTick(() => {
          filters.value.time.value = restoredValues.time;
          filters.value.service.value = restoredValues.service;
          filters.value.pt_name_1.value = restoredValues.pt_name_1;
          filters.value.id_1.value = restoredValues.id_1;
          filters.value.phone_1.value = restoredValues.phone_1;
          filters.value.pt_name_2.value = restoredValues.pt_name_2;
          filters.value.id_2.value = restoredValues.id_2;
          filters.value.phone_2.value = restoredValues.phone_2;
          filters.value.remarks.value = restoredValues.remarks;
          filters.value.last_edit.value = restoredValues.last_edit;
          console.log('Restored values AFTER showing filters, pt_name_1:', filters.value.pt_name_1.value);

          // Wait another tick to ensure filters are rendered, then reapply
          nextTick(() => {
            // Check if any filters are active
            const anyFilterActive =
              (filters.value.time.value !== null && filters.value.time.value !== undefined) ||
              (filters.value.service.value !== null && filters.value.service.value !== undefined) ||
              (filters.value.pt_name_1.value !== null && filters.value.pt_name_1.value !== undefined) ||
              (filters.value.id_1.value !== null && filters.value.id_1.value !== undefined) ||
              (filters.value.phone_1.value !== null && filters.value.phone_1.value !== undefined) ||
              (filters.value.pt_name_2.value !== null && filters.value.pt_name_2.value !== undefined) ||
              (filters.value.id_2.value !== null && filters.value.id_2.value !== undefined) ||
              (filters.value.phone_2.value !== null && filters.value.phone_2.value !== undefined) ||
              (filters.value.remarks.value !== null && filters.value.remarks.value !== undefined && filters.value.remarks.value !== '') ||
              (filters.value.last_edit.value !== null && filters.value.last_edit.value !== undefined);

            console.log('Any filter active?', anyFilterActive);
            if (anyFilterActive) {
              // Reapply filters to the new data
              console.log('Applying filter snapshot...');
              applyFilterSnapshot();
            }
          });
        });
      });
    }
  });
});

// Fetch public holidays from Firestore
const fetchPublicHolidays = async () => {
  try {
    const querySnapshot = await getDocs(collection(db, 'public_holidays'));
    const holidays = [];
    querySnapshot.forEach((doc) => {
      holidays.push(doc.id); // Document ID is the date string
    });
    publicHolidays.value = holidays;
    generateDisabledDates();
  } catch (error) {
    console.error('Error fetching public holidays:', error);
  }
};

// Generate disabled dates (Saturdays, Sundays, and public holidays)
const generateDisabledDates = () => {
  const disabled = [];

  // Generate dates for the next 2 years to cover calendar range
  const startDate = dayjs().subtract(1, 'year');
  const endDate = dayjs().add(2, 'year');
  let currentDate = startDate;

  while (currentDate.isBefore(endDate)) {
    const dayOfWeek = currentDate.day(); // 0 = Sunday, 6 = Saturday
    const dateStr = currentDate.format('YYYY-MM-DD');

    // Disable Saturdays (6) and Sundays (0)
    if (dayOfWeek === 0 || dayOfWeek === 6) {
      disabled.push(currentDate.toDate());
    }

    // Disable public holidays
    if (publicHolidays.value.includes(dateStr)) {
      disabled.push(currentDate.toDate());
    }

    currentDate = currentDate.add(1, 'day');
  }

  disabledDates.value = disabled;
};

// Handle calendar date selection
const onDateSelect = (event) => {
  const selectedDateStr = dayjs(event).format('YYYY-MM-DD');
  store.setDate(selectedDateStr);
  editedIds.value.clear();
  // Don't clear filters - they will be reapplied when new data loads
};

// Mark appointment as edited and update last activity time
const markAsEdited = (appointmentId) => {
  editedIds.value.add(appointmentId);
  const now = Date.now();
  lastActivityTime.value.set(appointmentId, now);

  // Store in localStorage for persistence and access by store
  localStorage.setItem(`activity_${appointmentId}`, now.toString());
  console.log(`Activity recorded for ${appointmentId} at ${new Date().toLocaleTimeString()}`);
};

// Track field focus to prevent updates during typing
const handleFieldFocus = (appointmentId, fieldName) => {
  focusedField.value = `${appointmentId}_${fieldName}`;
  const now = Date.now();
  lastActivityTime.value.set(appointmentId, now);

  // Store in localStorage for persistence and access by store
  localStorage.setItem(`activity_${appointmentId}`, now.toString());
  console.log('Field focused:', focusedField.value);
};

const handleFieldBlur = (appointmentId, fieldName) => {
  const key = `${appointmentId}_${fieldName}`;
  if (focusedField.value === key) {
    focusedField.value = null;
    console.log('Field blurred:', key);
  }
  // NOTE: We do NOT update activity time on blur - only on focus and input
  // This ensures that when user clicks away, the idle timer starts counting
};

// Get last activity time for an appointment (for auto-unlock logic)
const getLastActivityTime = (appointmentId) => {
  return lastActivityTime.value.get(appointmentId) || null;
};

// Search modal functions
const openSearchModal = () => {
  showSearchModal.value = true;
  searchQuery.value = '';
  searchResults.value = [];
};

const closeSearchModal = () => {
  showSearchModal.value = false;
  searchQuery.value = '';
  searchResults.value = [];
};

// Watch search query and perform search
watch(searchQuery, async (newQuery) => {
  if (!newQuery || newQuery.trim().length === 0) {
    searchResults.value = [];
    return;
  }

  searchLoading.value = true;
  try {
    const results = await store.searchAppointments(newQuery);
    searchResults.value = results;
  } catch (error) {
    console.error('Search error:', error);
    toast.add({
      severity: 'error',
      summary: 'Search Error',
      detail: 'Failed to search appointments',
      life: 3000
    });
  } finally {
    searchLoading.value = false;
  }
});

// Handle appointment selection from search results
const selectAppointmentFromSearch = (appointment) => {
  // Store the appointment data to apply filters after navigation
  searchAppointmentToFilter.value = {
    time: appointment.time,
    service: appointment.service,
    pt_name_1: appointment.pt_name_1,
    id_1: appointment.id_1,
    phone_1: appointment.phone_1,
    pt_name_2: appointment.pt_name_2,
    id_2: appointment.id_2,
    phone_2: appointment.phone_2
  };

  // Set flag to indicate we're navigating from search
  navigatingFromSearch.value = true;

  // Close the modal
  closeSearchModal();

  // Set the date to the appointment's date (this will trigger appointment loading)
  store.setDate(appointment.date);

  // Show success message
  toast.add({
    severity: 'success',
    summary: 'Appointment Found',
    detail: `Showing appointment on ${dayjs(appointment.date).format('MMMM D, YYYY')}`,
    life: 3000
  });
};

// Handle ID field input with auto-formatting (real-time on keystroke)
const handleIdInput = (appointment, field, event) => {
  const input = event.target;
  const cursorPos = input.selectionStart;
  const newValue = input.value;

  // Apply formatting - extracts valid characters and trims to format
  const formattedValue = formatIdField(newValue);

  // Track error state for tooltip
  const errorKey = `${appointment.id}_${field}`;

  // Check if the user exceeded the limit or entered invalid characters
  if (newValue.length > formattedValue.length || newValue !== formattedValue) {
    // Set error state to show tooltip
    fieldErrors.value[errorKey] = true;

    // Clear error after 3 seconds
    setTimeout(() => {
      fieldErrors.value[errorKey] = false;
    }, 3000);
  } else {
    // Clear error immediately if input is valid
    fieldErrors.value[errorKey] = false;
  }

  // Update the appointment in the store
  const appt = store.appointments.find(a => a.id === appointment.id);
  if (appt) {
    appt[field] = formattedValue;
  }

  // Update the input element's value directly
  input.value = formattedValue;

  // Restore cursor position (at the end if value was trimmed)
  const newCursorPos = Math.min(cursorPos, formattedValue.length);
  input.setSelectionRange(newCursorPos, newCursorPos);

  markAsEdited(appointment.id);
};

// Handle Phone field input with auto-formatting (real-time on keystroke)
const handlePhoneInput = (appointment, field, event) => {
  const input = event.target;
  const cursorPos = input.selectionStart;
  const newValue = input.value;

  // Apply formatting - extracts valid characters and trims to format
  const formattedValue = formatPhoneField(newValue);

  // Track error state for tooltip
  const errorKey = `${appointment.id}_${field}`;

  // Check if the user exceeded the limit or entered invalid characters
  if (newValue.length > formattedValue.length || newValue !== formattedValue) {
    // Set error state to show tooltip
    fieldErrors.value[errorKey] = true;

    // Clear error after 3 seconds
    setTimeout(() => {
      fieldErrors.value[errorKey] = false;
    }, 3000);
  } else {
    // Clear error immediately if input is valid
    fieldErrors.value[errorKey] = false;
  }

  // Update the appointment in the store
  const appt = store.appointments.find(a => a.id === appointment.id);
  if (appt) {
    appt[field] = formattedValue;
  }

  // Update the input element's value directly
  input.value = formattedValue;

  // Restore cursor position (at the end if value was trimmed)
  const newCursorPos = Math.min(cursorPos, formattedValue.length);
  input.setSelectionRange(newCursorPos, newCursorPos);

  markAsEdited(appointment.id);
};

// Book appointment
const bookAppointment = async (appointment) => {
  // Prevent multiple simultaneous bookings
  if (bookingIds.value.has(appointment.id)) {
    console.log('Booking already in progress for:', appointment.id);
    return;
  }

  // Check if already booked
  if (appointment.booked_by) {
    console.log('Appointment already booked by:', appointment.booked_by);
    toast.add({
      severity: 'warn',
      summary: 'Already Booked',
      detail: 'This appointment is already booked',
      life: 3000
    });
    return;
  }

  console.log('Booking appointment:', appointment.id);
  bookingIds.value.add(appointment.id);

  try {
    const result = await store.bookAppointment(appointment.id);

    if (result.success) {
      // Initialize activity time when booking
      const now = Date.now();
      lastActivityTime.value.set(appointment.id, now);
      localStorage.setItem(`activity_${appointment.id}`, now.toString());
      console.log(`Activity time initialized for ${appointment.id}`);

      // Save original values for cancel functionality
      const original = {
        pt_name_1: appointment.pt_name_1,
        id_1: appointment.id_1,
        phone_1: appointment.phone_1,
        pt_name_2: appointment.pt_name_2,
        id_2: appointment.id_2,
        phone_2: appointment.phone_2,
        remarks: appointment.remarks
      };
      originalValues.value.set(appointment.id, original);

      // Also store in localStorage for auto-unlock to access
      localStorage.setItem(`original_${appointment.id}`, JSON.stringify(original));
      console.log(`Original values saved for ${appointment.id}`);

      toast.add({
        severity: 'success',
        summary: 'Booked',
        detail: 'Appointment booked for editing',
        life: 3000
      });
    } else {
      toast.add({
        severity: 'error',
        summary: 'Error',
        detail: 'Failed to book appointment',
        life: 3000
      });
    }
  } catch (error) {
    console.error('Error in bookAppointment:', error);
    toast.add({
      severity: 'error',
      summary: 'Error',
      detail: 'An error occurred while booking',
      life: 3000
    });
  } finally {
    bookingIds.value.delete(appointment.id);
  }
};

// Cancel booking
const cancelBooking = async (appointment) => {
  // Prevent multiple simultaneous cancellations
  if (cancelingIds.value.has(appointment.id)) {
    console.log('Cancellation already in progress for:', appointment.id);
    return;
  }

  // Check if user can cancel
  if (!isEditableByCurrentUser(appointment)) {
    console.log('Cannot cancel - not editable by current user');
    toast.add({
      severity: 'warn',
      summary: 'Cannot Cancel',
      detail: 'You cannot cancel this booking',
      life: 3000
    });
    return;
  }

  console.log('Cancelling booking:', appointment.id);
  cancelingIds.value.add(appointment.id);

  try {
    // Get original values to restore
    const original = originalValues.value.get(appointment.id);

    // Pass original values to store so it can restore them in the database
    const result = await store.cancelBooking(appointment.id, original);

    if (result.success) {
      // Clean up
      originalValues.value.delete(appointment.id);
      editedIds.value.delete(appointment.id);
      lastActivityTime.value.delete(appointment.id);
      localStorage.removeItem(`activity_${appointment.id}`);
      localStorage.removeItem(`original_${appointment.id}`);

      toast.add({
        severity: 'info',
        summary: 'Cancelled',
        detail: 'Booking cancelled',
        life: 3000
      });
    } else {
      toast.add({
        severity: 'error',
        summary: 'Error',
        detail: 'Failed to cancel booking',
        life: 3000
      });
    }
  } catch (error) {
    console.error('Error in cancelBooking:', error);
    toast.add({
      severity: 'error',
      summary: 'Error',
      detail: 'An error occurred while cancelling',
      life: 3000
    });
  } finally {
    cancelingIds.value.delete(appointment.id);
  }
};

// Save appointment
const saveAppointment = async (appointment) => {
  // Prevent multiple simultaneous saves
  if (savingIds.value.has(appointment.id)) {
    console.log('Save already in progress for:', appointment.id);
    return;
  }

  // Check if user can save
  if (!isEditableByCurrentUser(appointment)) {
    console.log('Cannot save - not editable by current user');
    toast.add({
      severity: 'warn',
      summary: 'Cannot Save',
      detail: 'You cannot save this appointment',
      life: 3000
    });
    return;
  }

  console.log('Saving appointment:', appointment.id);
  savingIds.value.add(appointment.id);

  try {
    // Format ID and Phone fields before saving
    const updates = {
      pt_name_1: appointment.pt_name_1 || '',
      id_1: formatIdField(appointment.id_1 || ''),
      phone_1: formatPhoneField(appointment.phone_1 || ''),
      pt_name_2: appointment.pt_name_2 || '',
      id_2: formatIdField(appointment.id_2 || ''),
      phone_2: formatPhoneField(appointment.phone_2 || ''),
      remarks: appointment.remarks || ''
    };

    const result = await store.saveAppointment(appointment.id, updates);

    if (result.success) {
      // Clean up original values since we saved
      originalValues.value.delete(appointment.id);

      editedIds.value.delete(appointment.id);
      lastActivityTime.value.delete(appointment.id);
      localStorage.removeItem(`activity_${appointment.id}`);
      localStorage.removeItem(`original_${appointment.id}`);

      toast.add({
        severity: 'success',
        summary: 'Success',
        detail: 'Appointment saved successfully',
        life: 3000
      });
    } else {
      toast.add({
        severity: 'error',
        summary: 'Error',
        detail: 'Failed to save appointment',
        life: 3000
      });
    }
  } catch (error) {
    console.error('Error in saveAppointment:', error);
    toast.add({
      severity: 'error',
      summary: 'Error',
      detail: 'An error occurred while saving',
      life: 3000
    });
  } finally {
    savingIds.value.delete(appointment.id);
  }
};

// Export filtered appointments to Excel
const exportToExcel = () => {
  try {
    // Get the appointments to export (respects current filters)
    const dataToExport = filteredAppointments.value;

    if (dataToExport.length === 0) {
      toast.add({
        severity: 'warn',
        summary: 'No Data',
        detail: 'No appointments to export',
        life: 3000
      });
      return;
    }

    // Prepare data for Excel export
    const excelData = dataToExport.map(apt => ({
      'Date': apt.date || '',
      'Weekday': apt.weekday || '',
      'Time': apt.time || '',
      'Service': apt.service || '',
      'Pt Name 1': apt.pt_name_1 || '',
      'ID 1': apt.id_1 || '',
      'Phone 1': apt.phone_1 || '',
      'Pt Name 2': apt.pt_name_2 || '',
      'ID 2': apt.id_2 || '',
      'Phone 2': apt.phone_2 || '',
      'Remarks': apt.remarks || '',
      'Last Edit': apt.last_edit || ''
    }));

    // Create workbook and worksheet
    const worksheet = XLSX.utils.json_to_sheet(excelData);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Appointments');

    // Set column widths for better readability
    const columnWidths = [
      { wch: 12 }, // Date
      { wch: 10 }, // Weekday
      { wch: 8 },  // Time
      { wch: 15 }, // Service
      { wch: 20 }, // Pt Name 1
      { wch: 10 }, // ID 1
      { wch: 10 }, // Phone 1
      { wch: 20 }, // Pt Name 2
      { wch: 10 }, // ID 2
      { wch: 10 }, // Phone 2
      { wch: 30 }, // Remarks
      { wch: 18 }  // Last Edit
    ];
    worksheet['!cols'] = columnWidths;

    // Generate filename with current date
    const filename = `appointments_${store.selectedDate}_${dayjs().format('YYYYMMDDHHmmss')}.xlsx`;

    // Write and download the file
    XLSX.writeFile(workbook, filename);

    toast.add({
      severity: 'success',
      summary: 'Export Successful',
      detail: `Exported ${dataToExport.length} appointment(s) to ${filename}`,
      life: 3000
    });
  } catch (error) {
    console.error('Error exporting to Excel:', error);
    toast.add({
      severity: 'error',
      summary: 'Export Failed',
      detail: 'An error occurred while exporting',
      life: 3000
    });
  }
};

// Initialize on mount
onMounted(() => {
  store.subscribeToAppointments();
  fetchPublicHolidays();
});

// Cleanup on unmount
onUnmounted(() => {
  store.cleanup();
});
</script>

<style scoped>
.appointment-view {
  padding: 0.5rem;
  max-width: 100%;
  margin: 0 auto;
  width: 100%;
}

.header {
  text-align: center;
  margin-bottom: 2rem;
  padding: 2rem 1rem;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  border-radius: 16px;
  box-shadow: 0 10px 30px rgba(102, 126, 234, 0.3);
  position: relative;
  overflow: hidden;
  cursor: pointer;
  transition: all 0.3s ease;
}

.header:hover {
  transform: translateY(-2px);
  box-shadow: 0 15px 40px rgba(102, 126, 234, 0.4);
}

.header::before {
  content: '';
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: linear-gradient(45deg, rgba(255,255,255,0.1) 0%, rgba(255,255,255,0) 100%);
  pointer-events: none;
}

.header h1 {
  color: #ffffff;
  font-size: 2.5rem;
  font-weight: 700;
  margin: 0 0 0.5rem 0;
  letter-spacing: -0.5px;
  text-shadow: 0 2px 10px rgba(0, 0, 0, 0.2);
  position: relative;
  z-index: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 1rem;
}

.header-icon {
  font-size: 2.5rem;
  filter: drop-shadow(0 2px 4px rgba(0, 0, 0, 0.2));
}

.header-subtitle {
  color: rgba(255, 255, 255, 0.95);
  font-size: 1.1rem;
  font-weight: 400;
  letter-spacing: 1px;
  text-transform: uppercase;
  position: relative;
  z-index: 1;
}

.admin-hint {
  color: rgba(255, 255, 255, 0.85);
  font-size: 0.9rem;
  margin-top: 0.5rem;
  font-style: italic;
  position: relative;
  z-index: 1;
}

.date-navigation {
  display: flex;
  justify-content: center;
  align-items: flex-start;
  gap: 0.5rem;
  margin-bottom: 1rem;
  flex-wrap: wrap;
  position: relative;
}

.search-button {
  position: absolute;
  right: 0;
  bottom: 0;
}

.calendar-container {
  display: flex;
  justify-content: center;
}

.selected-date {
  text-align: center;
  margin-bottom: 1.5rem;
  padding: 1.5rem;
  background: linear-gradient(135deg, #f5f7fa 0%, #c3cfe2 100%);
  border-radius: 12px;
  box-shadow: 0 4px 15px rgba(0, 0, 0, 0.08);
}

.selected-date h2 {
  color: #2c3e50;
  font-size: 1.8rem;
  font-weight: 600;
  margin: 0;
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
  align-items: center;
}

.date-label {
  font-size: 1rem;
  font-weight: 400;
  color: #64748b;
  text-transform: uppercase;
  letter-spacing: 2px;
}

.date-value {
  font-size: 2rem;
  font-weight: 700;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  background-clip: text;
}

.loading {
  display: flex;
  justify-content: center;
  align-items: center;
  min-height: 400px;
}

.appointments-table {
  margin-top: 0.5rem;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
  border-radius: 8px;
  overflow: hidden;
  width: 100%;
}

.readonly-field {
  display: block;
  padding: 0.25rem;
  color: #495057;
  font-weight: 500;
  font-size: 0.85rem;
}

.editable-input {
  width: 100%;
}

.no-data {
  display: flex;
  justify-content: center;
  margin-top: 2rem;
}

:deep(.p-datatable .p-datatable-thead > tr > th) {
  background-color: #3b82f6;
  color: white;
  font-weight: 600;
  padding: 0.4rem 0.3rem;
  font-size: 0.85rem;
}

:deep(.p-datatable .p-datatable-tbody > tr > td) {
  padding: 0.25rem 0.3rem;
}

:deep(.p-datatable .p-datatable-tbody > tr:hover) {
  background-color: #f8f9fa;
}

:deep(.p-inputtext),
:deep(.p-inputtextarea) {
  font-size: 0.85rem;
  padding: 0.3rem 0.4rem;
}

:deep(.p-button-sm) {
  padding: 0.3rem 0.6rem;
  font-size: 0.8rem;
}

.action-buttons {
  display: flex;
  gap: 0.3rem;
  flex-wrap: wrap;
}

.action-buttons .p-button {
  flex: 1;
  min-width: 70px;
}

.locked-indicator {
  display: flex;
  align-items: center;
  gap: 0.3rem;
  color: #ef4444;
  font-size: 0.85rem;
  font-weight: 500;
}

.locked-text {
  font-size: 0.8rem;
}

:deep(.p-inputtext:disabled),
:deep(.p-inputtextarea:disabled) {
  background-color: #f3f4f6;
  opacity: 0.7;
  cursor: not-allowed;
}

/* Row state indicators */
:deep(.row-saving) {
  position: relative;
  opacity: 0.7;
  pointer-events: none;
}

:deep(.row-saving::after) {
  content: 'Saving...';
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  background: rgba(34, 197, 94, 0.95);
  color: white;
  padding: 0.5rem 1rem;
  border-radius: 4px;
  font-weight: 600;
  z-index: 1000;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.2);
}

:deep(.row-booking) {
  position: relative;
  opacity: 0.7;
}

:deep(.row-booking::after) {
  content: 'Booking...';
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  background: rgba(59, 130, 246, 0.95);
  color: white;
  padding: 0.5rem 1rem;
  border-radius: 4px;
  font-weight: 600;
  z-index: 1000;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.2);
}

/* Timeslot color coding - 8 different color schemes */
:deep(.timeslot-color-0) {
  background-color: #fef3c7 !important;
}

:deep(.timeslot-color-1) {
  background-color: #dbeafe !important;
}

:deep(.timeslot-color-2) {
  background-color: #fce7f3 !important;
}

:deep(.timeslot-color-3) {
  background-color: #d1fae5 !important;
}

:deep(.timeslot-color-4) {
  background-color: #e0e7ff !important;
}

:deep(.timeslot-color-5) {
  background-color: #fce4ec !important;
}

:deep(.timeslot-color-6) {
  background-color: #e1f5fe !important;
}

:deep(.timeslot-color-7) {
  background-color: #f3e5f5 !important;
}

:deep(.timeslot-color-0:hover),
:deep(.timeslot-color-1:hover),
:deep(.timeslot-color-2:hover),
:deep(.timeslot-color-3:hover),
:deep(.timeslot-color-4:hover),
:deep(.timeslot-color-5:hover),
:deep(.timeslot-color-6:hover),
:deep(.timeslot-color-7:hover) {
  filter: brightness(0.95);
}

/* Invalid input styling */
.p-invalid {
  border-color: #ef4444 !important;
  border-width: 2px !important;
}

.p-invalid:focus {
  outline: none;
  box-shadow: 0 0 0 0.2rem rgba(239, 68, 68, 0.25) !important;
}

/* Filter input styling */
:deep(.p-column-filter) {
  width: 100%;
  font-size: 0.75rem;
  padding: 0.25rem 0.35rem;
  background-color: #f8f9fa;
  border: 1px solid #dee2e6;
}

:deep(.p-column-filter:focus) {
  border-color: #3b82f6;
  box-shadow: 0 0 0 0.1rem rgba(59, 130, 246, 0.25);
}

/* Select dropdown filter styling */
:deep(.p-column-filter.p-select) {
  padding: 0;
}

:deep(.p-column-filter.p-select .p-select-label) {
  font-size: 0.75rem;
  padding: 0.25rem 0.35rem;
}

:deep(.p-column-filter.p-select .p-select-dropdown) {
  width: 1.5rem;
}

:deep(.p-select-overlay .p-select-option) {
  font-size: 0.75rem;
  padding: 0.3rem 0.5rem;
}

/* Empty option styling */
.empty-option {
  font-style: italic;
  color: #6c757d;
  opacity: 0.8;
}

/* Prevent Select overlay from interfering with underlying elements */
:deep(.p-select-overlay) {
  z-index: 9999 !important;
  pointer-events: auto !important;
}

/* Ensure filter cells stop event propagation */
:deep(.p-datatable .p-datatable-thead > tr:last-child > th) {
  position: relative;
  isolation: isolate;
}

/* Sort icons styling */
:deep(.p-datatable .p-sortable-column .p-sortable-column-icon) {
  color: rgba(255, 255, 255, 0.7);
  margin-left: 0.25rem;
}

:deep(.p-datatable .p-sortable-column:hover .p-sortable-column-icon) {
  color: rgba(255, 255, 255, 1);
}

:deep(.p-datatable .p-sortable-column.p-highlight .p-sortable-column-icon) {
  color: #ffffff;
}

/* Filter row styling */
:deep(.p-datatable .p-datatable-thead > tr:last-child > th) {
  background-color: #e3f2fd;
  padding: 0.3rem 0.3rem;
}

:deep(.p-datatable .p-datatable-thead > tr:first-child > th) {
  border-bottom: 1px solid rgba(255, 255, 255, 0.3);
}

/* Export button styling */
.export-button {
  width: 100%;
  font-size: 0.75rem;
  padding: 0.4rem 0.5rem;
}

.export-button :deep(.p-button-label) {
  font-weight: 600;
}

.export-button :deep(.p-button-icon) {
  font-size: 0.85rem;
}

/* Search modal styling */
.search-modal-content {
  padding: 1rem 0;
}

.search-input-container {
  margin-bottom: 1.5rem;
}

.search-input {
  width: 100%;
  font-size: 1rem;
  padding: 0.75rem;
}

.search-loading {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 1rem;
  padding: 2rem;
  color: #666;
}

.search-no-results {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  padding: 2rem;
  color: #666;
  justify-content: center;
}

.search-no-results i {
  font-size: 1.5rem;
  color: #999;
}

.search-hint {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  padding: 2rem;
  color: #999;
  justify-content: center;
  font-style: italic;
}

.search-hint i {
  font-size: 1.5rem;
}

.search-results-header {
  font-weight: 600;
  color: #667eea;
  margin-bottom: 1rem;
  padding: 0.5rem;
  background: #f5f7fa;
  border-radius: 6px;
}

.search-results-list {
  max-height: 400px;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
}

.search-result-item {
  padding: 1rem;
  border: 1px solid #e0e0e0;
  border-radius: 8px;
  cursor: pointer;
  transition: all 0.2s ease;
  background: white;
}

.search-result-item:hover {
  border-color: #667eea;
  background: #f5f7fa;
  transform: translateX(4px);
  box-shadow: 0 2px 8px rgba(102, 126, 234, 0.15);
}

.result-date {
  font-weight: 600;
  color: #667eea;
  margin-bottom: 0.5rem;
  display: flex;
  align-items: center;
  gap: 0.5rem;
}

.result-time {
  display: inline-flex;
  align-items: center;
  gap: 0.5rem;
  color: #666;
  font-size: 0.9rem;
  margin-right: 1rem;
}

.result-service {
  display: inline-block;
  background: #e8eaf6;
  color: #5c6bc0;
  padding: 0.25rem 0.75rem;
  border-radius: 12px;
  font-size: 0.85rem;
  font-weight: 500;
}

.result-details {
  margin-top: 0.75rem;
  padding-top: 0.75rem;
  border-top: 1px solid #f0f0f0;
}

.result-field {
  color: #333;
  font-size: 0.9rem;
  margin-bottom: 0.25rem;
}

.result-field strong {
  color: #667eea;
  margin-right: 0.5rem;
}

.search-dialog :deep(.p-dialog-header) {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: white;
}

.search-dialog :deep(.p-dialog-title) {
  color: white;
  font-weight: 600;
}

.search-dialog :deep(.p-dialog-header-close) {
  color: white;
}

.search-dialog :deep(.p-dialog-header-close:hover) {
  background: rgba(255, 255, 255, 0.2);
}

/* Filter Controls */
.filter-controls {
  display: flex;
  justify-content: flex-end;
  margin-bottom: 1rem;
  padding: 0.5rem 0;
}

.reset-filters-button {
  font-size: 0.875rem;
}

.reset-filters-button:hover {
  background: #f5f7fa;
}
</style>

