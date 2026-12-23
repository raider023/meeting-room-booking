<template>
  <BookingPage
    :store="bookingStore"
    :dt="dateTime"
    :constraints="bookingConstraints"
  />
</template>

<script setup lang="ts">
import BookingPage from '~/pages/booking/BookingPage.vue';
import { bookingConstraints, bookingStore, dateTime } from './init';
</script>
