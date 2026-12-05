
import "dotenv/config";
import mongoose from "mongoose";

import User from "../models/User.js";
import Department from "../models/Department.js";
import Appointment from "../models/Appointment.js";
import QueueEntry from "../models/QueueEntry.js";
import QueueCounter from "../models/QueueCounter.js";
import Notification from "../models/Notification.js";

const DEMO_PASSWORD = "CareQueueDemo2026!";

const demoUsers = [
  {
    fullName: "CareQueue Administrator",
    email: "admin@carequeue.demo",
    role: "ADMIN",
    phone: "08030000001"
  },
  {
    fullName: "Grace Receptionist",
    email: "grace@carequeue.demo",
    role: "RECEPTIONIST",
    phone: "08030000002"
  },
  {
    fullName: "Samuel Receptionist",
    email: "samuel@carequeue.demo",
    role: "RECEPTIONIST",
    phone: "08030000003"
  },
  {
    fullName: "Dr. James Okafor",
    email: "james@carequeue.demo",
    role: "DOCTOR",
    phone: "08030000004"
  },
  {
    fullName: "Dr. Adaeze Eze",
    email: "adaeze@carequeue.demo",
    role: "DOCTOR",
    phone: "08030000005"
  },
  {
    fullName: "Dr. Michael Bello",
    email: "michael@carequeue.demo",
    role: "DOCTOR",
    phone: "08030000006"
  },
  {
    fullName: "Dr. Esther Williams",
    email: "esther@carequeue.demo",
    role: "DOCTOR",
    phone: "08030000007"
  },
  ...[
    "Chinedu Okoro",
    "Fatima Ibrahim",
    "David Johnson",
    "Maryam Yusuf",
    "Emeka Nwosu",
    "Blessing Adeyemi",
    "Tunde Bakare",
    "Ngozi Eze",
    "Daniel Musa",
    "Sarah Peter",
    "Ibrahim Sule",
    "Victoria James",
    "Samuel Adebayo",
    "Joy Olamide",
    "Peter Okon"
  ].map((name, index) => ({
    fullName: name,
    email: `patient${index + 1}@carequeue.demo`,
    role: "PATIENT",
    phone: `080400000${String(index + 1).padStart(2, "0")}`
  }))
];

const departments = [
  {
    name: "General Medicine",
    description: "General medical consultations and primary care."
  },
  {
    name: "Paediatrics",
    description: "Healthcare services for infants and children."
  },
  {
    name: "Cardiology",
    description: "Heart and cardiovascular consultations."
  },
  {
    name: "Dermatology",
    description: "Skin, hair and nail consultations."
  },
  {
    name: "Emergency",
    description: "Urgent assessment and emergency care."
  }
];

const doctorEmails = [
  "james@carequeue.demo",
  "adaeze@carequeue.demo",
  "michael@carequeue.demo",
  "esther@carequeue.demo"
];

const departmentNames = [
  "General Medicine",
  "Paediatrics",
  "Cardiology",
  "Dermatology"
];

const priorities = [
  "EMERGENCY",
  "HIGH",
  "NORMAL",
  "NORMAL",
  "HIGH",
  "NORMAL",
  "NORMAL",
  "EMERGENCY",
  "NORMAL",
  "HIGH"
];

const queueStatuses = [
  "WAITING",
  "WAITING",
  "IN_CONSULTATION",
  "SERVED",
  "WAITING",
  "SERVED",
  "SKIPPED",
  "WAITING",
  "WAITING",
  "SERVED"
];

const appointmentReasons = [
  "General medical consultation",
  "Routine health check",
  "Follow-up appointment",
  "Medical assessment",
  "Specialist consultation"
];

function dateAtOffset(days, hour = 10, minute = 0) {
  const date = new Date();
  date.setDate(date.getDate() + days);
  date.setHours(hour, minute, 0, 0);
  return date;
}

function getQueueDate(date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

async function seedUsers() {
  const result = {};

  for (const data of demoUsers) {
    let user = await User.findOne({ email: data.email });

    if (!user) {
      user = await User.create({
        ...data,
        password: DEMO_PASSWORD,
        isActive: true
      });

      console.log(`Created user: ${data.email}`);
    } else {
      console.log(`Existing user reused: ${data.email}`);
    }

    result[data.email] = user;
  }

  return result;
}

async function seedDepartments() {
  const result = {};

  for (const data of departments) {
    const department = await Department.findOneAndUpdate(
      { name: data.name },
      { $setOnInsert: data },
      {
        new: true,
        upsert: true,
        runValidators: true
      }
    );

    result[data.name] = department;
  }

  console.log("Departments ready.");

  return result;
}

function getAppointmentStatus(index) {
  if (index < 10) {
    const queueStatus = queueStatuses[index];

    if (queueStatus === "SERVED") {
      return "COMPLETED";
    }

    return "CHECKED_IN";
  }

  if (index === 10) return "CANCELLED";
  if (index === 11) return "NO_SHOW";

  return "BOOKED";
}

async function seedAppointments(users, depts) {
  const patientUsers = demoUsers.filter(
    user => user.role === "PATIENT"
  );

  const appointmentMap = new Map();

  let created = 0;
  let reused = 0;

  for (let i = 0; i < patientUsers.length; i++) {
    const patient = users[patientUsers[i].email];

    const doctor = users[
      doctorEmails[i % doctorEmails.length]
    ];

    const department = depts[
      departmentNames[i % departmentNames.length]
    ];

    // First ten appointments are scheduled for today
    // because they will have corresponding queue entries.
    const scheduledAt = dateAtOffset(
      i < 10 ? 0 : i < 13 ? 1 : 2,
      9 + (i % 7),
      (i % 2) * 30
    );

    const reason = appointmentReasons[i % appointmentReasons.length];

    let appointment = await Appointment.findOne({
      patient: patient._id,
      doctor: doctor._id,
      scheduledAt
    });

    const status = getAppointmentStatus(i);

    if (!appointment) {
      appointment = await Appointment.create({
        patient: patient._id,
        doctor: doctor._id,
        department: department._id,
        scheduledAt,
        reason,
        status,
        priority: i < 10 ? priorities[i] : "NORMAL"
      });

      created++;
    } else {
      // Update only records matching this seed's patient,
      // doctor and scheduled appointment.
      appointment.department = department._id;
      appointment.reason = reason;
      appointment.status = status;
      appointment.priority = i < 10 ? priorities[i] : "NORMAL";

      await appointment.save();

      reused++;
    }

    appointmentMap.set(patient._id.toString(), appointment);
  }

  console.log(
    `Appointments: ${created} created, ${reused} reused.`
  );

  return appointmentMap;
}

async function seedQueue(users, depts, appointmentMap) {
  const patientUsers = demoUsers.filter(
    user => user.role === "PATIENT"
  );

  const queueDate = getQueueDate();

  const queueNumbers = new Map();

  let created = 0;
  let reused = 0;

  for (let i = 0; i < 10; i++) {
    const patient = users[patientUsers[i].email];

    const doctor = users[
      doctorEmails[i % doctorEmails.length]
    ];

    const department = depts[
      departmentNames[i % departmentNames.length]
    ];

    const appointment = appointmentMap.get(
      patient._id.toString()
    );

    if (!appointment) {
      throw new Error(
        `Appointment missing for ${patient.email}`
      );
    }

    const checkedInAt = dateAtOffset(
      0,
      8 + Math.floor(i / 2),
      (i % 2) * 15
    );

    const status = queueStatuses[i];

    // Each doctor has an independent queue numbering sequence.
    const doctorId = doctor._id.toString();

    const nextNumber = (queueNumbers.get(doctorId) || 0) + 1;
    queueNumbers.set(doctorId, nextNumber);

    let entry = await QueueEntry.findOne({
      appointment: appointment._id
    });

    const entryData = {
      appointment: appointment._id,
      patient: patient._id,
      doctor: doctor._id,
      department: department._id,
      queueDate,
      queueNumber: nextNumber,
      priority: priorities[i],
      status,
      checkedInAt
    };

    if (status === "IN_CONSULTATION" || status === "SERVED") {
      entryData.startedAt = new Date(
        checkedInAt.getTime() + 10 * 60000
      );
    }

    if (status === "SERVED") {
      entryData.completedAt = new Date(
        checkedInAt.getTime() + 35 * 60000
      );
    }

    if (!entry) {
      entry = await QueueEntry.create(entryData);
      created++;
    } else {
      Object.assign(entry, entryData);
      await entry.save();
      reused++;
    }

    // Keep the counter at least as high as the highest
    // queue number created for this doctor today.
    await QueueCounter.findOneAndUpdate(
      {
        doctor: doctor._id,
        queueDate
      },
      {
        $max: { value: nextNumber }
      },
      {
        new: true,
        upsert: true,
        runValidators: true
      }
    );
  }

  console.log(
    `Queue entries: ${created} created, ${reused} reused.`
  );
  console.log("Queue counters updated.");
}

async function seedNotifications(users) {
  const recipients = [
    users["admin@carequeue.demo"],
    users["grace@carequeue.demo"],
    users["james@carequeue.demo"],
    users["patient1@carequeue.demo"]
  ];

  const samples = [
    {
      title: "New appointment scheduled",
      message: "A patient has scheduled a new hospital appointment.",
      type: "APPOINTMENT"
    },
    {
      title: "Queue priority updated",
      message: "A patient's queue priority has been updated by authorised staff.",
      type: "QUEUE"
    },
    {
      title: "Appointment reminder",
      message: "You have an upcoming hospital appointment.",
      type: "APPOINTMENT"
    },
    {
      title: "Welcome to CareQueue",
      message: "Your demo account is ready. You can now explore your dashboard.",
      type: "SYSTEM"
    }
  ];

  let created = 0;
  let reused = 0;

  for (let i = 0; i < samples.length; i++) {
    const recipient = recipients[i];

    const existing = await Notification.findOne({
      recipient: recipient._id,
      title: samples[i].title
    });

    if (existing) {
      reused++;
      continue;
    }

    await Notification.create({
      recipient: recipient._id,
      ...samples[i]
    });

    created++;
  }

  console.log(
    `Notifications: ${created} created, ${reused} reused.`
  );
}

async function main() {
  const mongoUri =
    process.env.MONGO_URI || process.env.MONGODB_URI;

  if (!mongoUri) {
    throw new Error(
      "MONGO_URI or MONGODB_URI is missing from your .env file."
    );
  }

  await mongoose.connect(mongoUri);

  console.log("Connected to MongoDB.");
  console.log("\nStarting CareQueue demo seeding...\n");

  const users = await seedUsers();
  const depts = await seedDepartments();

  const appointmentMap = await seedAppointments(users, depts);

  await seedQueue(users, depts, appointmentMap);

  await seedNotifications(users);

  console.log("\n======================================");
  console.log("CareQueue demo data seeding completed.");
  console.log("======================================");
  console.log(`Demo password for newly created accounts: ${DEMO_PASSWORD}`);
  console.log("Existing account passwords were not changed.");
}

main()
  .catch(error => {
    console.error("\nDemo seeding failed:");
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await mongoose.disconnect();
  });
