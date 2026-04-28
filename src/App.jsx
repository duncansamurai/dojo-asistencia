import React, { useEffect, useMemo, useState } from "react";
import { createClient } from "@supabase/supabase-js";

const supabaseUrl = "https://gaxnaumfwiopisvpjabs.supabase.co";
const supabaseAnonKey = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImdheG5hdW1md2lvcGlzdnBqYWJzIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzcyMzY4NjYsImV4cCI6MjA5MjgxMjg2Nn0.pT-R2r0DZAf4C3vJaH1y_Mqhf9bcGuP8Td-rsGf1-pU";

const supabase = createClient(supabaseUrl, supabaseAnonKey);

const initialStudents = [
  "Ana Rodríguez",
  "Carlos Méndez",
  "Daniela Torres",
  "Diego Fernández",
  "Laura Gómez",
  "Luis Pérez",
  "Mariana Castillo",
  "Mateo Herrera",
  "Sofía Ramírez",
  "Tomás Vargas",
];

const weeklySchedule = [
  { day: "Lunes", classes: [] },
  { day: "Martes", classes: [{ id: "martes-aikido-2000", name: "Aikido", time: "8:00 p.m." }] },
  {
    day: "Miércoles",
    classes: [
      { id: "miercoles-kenjutsu-1900", name: "Kenjutsu", time: "7:00 p.m." },
      { id: "miercoles-jujutsu-2000", name: "Jujutsu", time: "8:00 p.m." },
    ],
  },
  { day: "Jueves", classes: [{ id: "jueves-aikido-2000", name: "Aikido", time: "8:00 p.m." }] },
  { day: "Viernes", classes: [] },
  {
    day: "Sábado",
    classes: [
      { id: "sabado-kenjutsu-1245", name: "Kenjutsu", time: "12:45 p.m." },
      { id: "sabado-aikido-1400", name: "Aikido", time: "2:00 p.m." },
      { id: "sabado-jujutsu-1530", name: "Jujutsu", time: "3:30 p.m." },
    ],
  },
  { day: "Domingo", classes: [] },
];

const tuitionTypes = {
  normal: { label: "Mensualidad normal", amount: 28000 },
  two_for_one: { label: "Beca 2x1", amount: 14000 },
  full_scholarship: { label: "Beca 100%", amount: 0 },
};

function formatDateForDatabase(date) {
  return date.toISOString().slice(0, 10);
}

function getTodayDayName() {
  return new Date()
    .toLocaleDateString("es-ES", { weekday: "long" })
    .replace(/^./, (letter) => letter.toUpperCase());
}

function formatFullDate(date) {
  return date.toLocaleDateString("es-ES", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

function getFormattedTodayDate() {
  return formatFullDate(new Date());
}

function getWeekDates(weekOffset = 0) {
  const referenceDate = new Date();
  referenceDate.setDate(referenceDate.getDate() + weekOffset * 7);

  const dayIndex = referenceDate.getDay();
  const mondayOffset = dayIndex === 0 ? -6 : 1 - dayIndex;

  const monday = new Date(referenceDate);
  monday.setDate(referenceDate.getDate() + mondayOffset);

  const days = ["Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado", "Domingo"];

  return days.map((day, index) => {
    const date = new Date(monday);
    date.setDate(monday.getDate() + index);

    return {
      day,
      date,
      dateKey: formatDateForDatabase(date),
      fullLabel: formatFullDate(date),
      label: date.toLocaleDateString("es-ES", {
        day: "numeric",
        month: "short",
      }),
    };
  });
}

function buildAttendanceMap(records) {
  return records.reduce((map, record) => {
    if (!map[record.class_id]) map[record.class_id] = [];
    map[record.class_id].push(record.student_name);
    return map;
  }, {});
}

function buildAttendanceHistory(records) {
  return records.reduce((map, record) => {
    const key = `${record.date}|${record.class_id}`;
    if (!map[key]) map[key] = [];
    map[key].push(record.student_name);
    return map;
  }, {});
}

function calculateTuitionSummary(students, tuitionRecords) {
  return students.reduce(
    (totals, student) => {
      const record = tuitionRecords[student] || {
        tuition_type: "normal",
        paid: false,
        amount_paid: 0,
      };

      const expectedAmount = tuitionTypes[record.tuition_type]?.amount || 0;
      const paidAmount = Number(record.amount_paid || 0);
      const isPaid = record.tuition_type === "full_scholarship" || record.paid || paidAmount >= expectedAmount;

      totals.expected += expectedAmount;
      totals.paid += paidAmount;
      totals.pending += Math.max(expectedAmount - paidAmount, 0);
      totals.totalStudents += 1;

      if (isPaid) totals.upToDate += 1;
      else totals.pendingStudents += 1;

      if (record.tuition_type === "full_scholarship") totals.fullScholarships += 1;
      if (record.tuition_type === "two_for_one") totals.twoForOneStudents += 1;

      return totals;
    },
    {
      expected: 0,
      paid: 0,
      pending: 0,
      totalStudents: 0,
      upToDate: 0,
      pendingStudents: 0,
      fullScholarships: 0,
      twoForOneStudents: 0,
    }
  );
}

function formatCurrency(amount) {
  return `₡${Number(amount || 0).toLocaleString("es-CR")}`;
}

function runSelfTests() {
  const attendanceMap = buildAttendanceMap([
    { class_id: "aikido", student_name: "Ana" },
    { class_id: "aikido", student_name: "Luis" },
    { class_id: "jujutsu", student_name: "Ana" },
  ]);

  console.assert(attendanceMap.aikido.length === 2, "buildAttendanceMap groups students by class_id");
  console.assert(attendanceMap.jujutsu[0] === "Ana", "buildAttendanceMap preserves student names");

  const historyMap = buildAttendanceHistory([
    { date: "2026-04-27", class_id: "aikido", student_name: "Ana" },
  ]);

  console.assert(historyMap["2026-04-27|aikido"].includes("Ana"), "buildAttendanceHistory uses date and class_id keys");

  const summary = calculateTuitionSummary(["Ana", "Luis"], {
    Ana: { tuition_type: "normal", paid: true, amount_paid: 28000 },
    Luis: { tuition_type: "full_scholarship", paid: true, amount_paid: 0 },
  });

  console.assert(summary.expected === 28000, "calculateTuitionSummary handles scholarships correctly");
  console.assert(summary.upToDate === 2, "calculateTuitionSummary counts paid and scholarship students as up to date");

  const week = getWeekDates(0);
  console.assert(week.length === 7, "getWeekDates returns seven days");
  console.assert(week[0].day === "Lunes", "getWeekDates starts on Monday");
}

if (typeof window !== "undefined" && !window.__dojoAttendanceSelfTestsRun) {
  window.__dojoAttendanceSelfTestsRun = true;
  runSelfTests();
}

function LoginScreen({ onSignIn, loginError }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    setIsSubmitting(true);
    await onSignIn(email, password);
    setIsSubmitting(false);
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-[#f5efe6] p-4 text-[#24396e]">
      <form onSubmit={handleSubmit} className="w-full max-w-md rounded-[2rem] border border-white bg-[#f5efe6] p-6 shadow-xl">
        <h1 className="text-3xl font-black">Asistencia Ishinkan Budo</h1>
        <p className="mt-2 text-sm leading-6 text-[#24396e]/70">
          Ingresa con tu cuenta de instructor o administrador para gestionar el dojo.
        </p>

        <div className="mt-6 grid gap-3">
          <input
            type="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            placeholder="Correo electrónico"
            className="min-h-12 rounded-2xl border border-slate-200 bg-[#f5efe6] px-4 py-3 text-sm outline-none focus:border-[#24396e]"
            required
          />
          <input
            type="password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            placeholder="Contraseña"
            className="min-h-12 rounded-2xl border border-slate-200 bg-[#f5efe6] px-4 py-3 text-sm outline-none focus:border-[#24396e]"
            required
          />
        </div>

        {loginError && (
          <p className="mt-4 rounded-2xl border border-red-300 bg-red-50 px-4 py-3 text-sm font-semibold text-red-700">
            {loginError}
          </p>
        )}

        <button
          type="submit"
          disabled={isSubmitting}
          className="mt-5 min-h-12 w-full rounded-2xl bg-[#24396e] px-5 py-3 text-sm font-bold text-white hover:bg-[#1b2c57] disabled:opacity-60"
        >
          {isSubmitting ? "Ingresando..." : "Ingresar"}
        </button>
      </form>
    </main>
  );
}

function StudentManager({ students, onAddStudent, onDeleteStudent }) {
  const [newStudentName, setNewStudentName] = useState("");
  const [studentToDelete, setStudentToDelete] = useState(null);

  function handleAddStudent() {
    const cleanName = newStudentName.trim();
    if (!cleanName) return;
    onAddStudent(cleanName);
    setNewStudentName("");
  }

  return (
    <section className="mb-5 rounded-[1.5rem] border border-white bg-[#f5efe6]/70 p-4 shadow-sm sm:mb-6 sm:rounded-[2rem] sm:p-6">
      <div className="mb-4">
        <h2 className="text-xl font-black sm:text-2xl">Estudiantes</h2>
        <p className="mt-1 text-sm text-[#24396e]/70">Agrega o borra estudiantes sin modificar la programación.</p>
      </div>

      <div className="flex flex-col gap-3 sm:flex-row">
        <input
          value={newStudentName}
          onChange={(event) => setNewStudentName(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter") handleAddStudent();
          }}
          placeholder="Nombre del estudiante"
          className="min-h-12 flex-1 rounded-2xl border border-slate-200 bg-[#f5efe6] px-4 py-3 text-sm outline-none focus:border-[#24396e]"
        />
        <button
          type="button"
          onClick={handleAddStudent}
          className="min-h-12 rounded-2xl bg-[#24396e] px-5 py-3 text-sm font-bold text-white hover:bg-[#1b2c57]"
        >
          Agregar estudiante
        </button>
      </div>

      <div className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
        {students.map((student) => (
          <div
            key={student}
            className="flex items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-[#f5efe6] px-4 py-3"
          >
            <span className="text-sm font-semibold text-[#24396e]">{student}</span>
            <button
              type="button"
              onClick={() => setStudentToDelete(student)}
              className="rounded-xl border border-[#24396e]/20 px-3 py-1 text-xs font-bold text-[#24396e] hover:bg-[#e8e0d4]"
            >
              Borrar
            </button>
          </div>
        ))}
      </div>

      {studentToDelete && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 p-3 sm:items-center sm:p-4">
          <div className="w-full max-w-md rounded-[1.5rem] bg-[#f5efe6] p-5 shadow-2xl sm:rounded-[2rem] sm:p-6">
            <h3 className="text-2xl font-black text-[#24396e]">Confirmar borrado</h3>
            <p className="mt-3 text-sm leading-6 text-[#24396e]/80">
              ¿Estás seguro de borrar a <strong>{studentToDelete}</strong>? Esta acción también eliminará sus asistencias guardadas.
            </p>

            <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:justify-end">
              <button
                type="button"
                onClick={() => setStudentToDelete(null)}
                className="min-h-12 rounded-2xl border border-[#24396e]/20 px-4 py-3 text-sm font-bold text-[#24396e] hover:bg-[#e8e0d4]"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={() => {
                  onDeleteStudent(studentToDelete);
                  setStudentToDelete(null);
                }}
                className="rounded-2xl bg-[#24396e] px-4 py-3 text-sm font-bold text-white hover:bg-[#1b2c57]"
              >
                Sí, borrar estudiante
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}

function StudentPicker({ students, classId, attendance, onToggleStudent }) {
  const [search, setSearch] = useState("");

  const filteredStudents = useMemo(() => {
    return students.filter((student) => student.toLowerCase().includes(search.trim().toLowerCase()));
  }, [students, search]);

  return (
    <div className="mt-4 rounded-2xl border border-slate-200 bg-[#f5efe6] p-3 sm:mt-5 sm:rounded-3xl sm:p-4">
      <input
        value={search}
        onChange={(event) => setSearch(event.target.value)}
        placeholder="Buscar estudiante..."
        className="mb-4 w-full rounded-2xl border border-slate-200 bg-[#f5efe6] px-4 py-3 text-sm outline-none focus:border-slate-400"
      />

      <div className="grid gap-2 sm:grid-cols-2">
        {filteredStudents.map((student) => {
          const selected = attendance[classId]?.includes(student);

          return (
            <button
              key={student}
              type="button"
              onClick={() => onToggleStudent(classId, student)}
              className={`flex min-h-12 items-center justify-between rounded-2xl border px-4 py-3 text-left text-sm font-medium transition ${
                selected
                  ? "border-[#24396e] bg-[#24396e] text-white"
                  : "border-slate-200 bg-[#f5efe6] text-[#24396e] hover:bg-[#f5efe6]"
              }`}
            >
              <span>{student}</span>
              <span>{selected ? "✓" : ""}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

function TuitionManager({ students, tuitionRecords, selectedMonth, onSelectedMonthChange, onSaveTuition }) {
  const [showSummary, setShowSummary] = useState(false);

  const summary = useMemo(() => calculateTuitionSummary(students, tuitionRecords), [students, tuitionRecords]);

  function updateStudentTuition(student, changes) {
    const currentRecord = tuitionRecords[student] || {
      tuition_type: "normal",
      paid: false,
      amount_paid: 0,
    };

    const nextRecord = {
      ...currentRecord,
      ...changes,
    };

    const expectedAmount = tuitionTypes[nextRecord.tuition_type]?.amount || 0;

    if (nextRecord.tuition_type === "full_scholarship") {
      nextRecord.paid = true;
      nextRecord.amount_paid = 0;
    }

    if (changes.paid === true && nextRecord.tuition_type !== "full_scholarship") {
      nextRecord.amount_paid = expectedAmount;
    }

    if (changes.paid === false) {
      nextRecord.amount_paid = 0;
    }

    onSaveTuition(student, nextRecord);
  }

  if (students.length === 0) {
    return (
      <section className="mb-5 rounded-[1.5rem] border border-white bg-[#f5efe6]/70 p-4 shadow-sm sm:mb-6 sm:rounded-[2rem] sm:p-6">
        <h2 className="text-xl font-black sm:text-2xl">Mensualidades</h2>
        <p className="mt-1 text-sm text-[#24396e]/70">Agrega estudiantes para poder registrar mensualidades.</p>
      </section>
    );
  }

  return (
    <section className="mb-5 rounded-[1.5rem] border border-white bg-[#f5efe6]/70 p-4 shadow-sm sm:mb-6 sm:rounded-[2rem] sm:p-6">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <h2 className="text-xl font-black sm:text-2xl">Mensualidades</h2>
          <p className="mt-1 text-sm text-[#24396e]/70">Control mensual de pagos, becas 2x1 y becas 100%.</p>
        </div>

        <div className="flex flex-col gap-3 sm:flex-row">
          <input
            type="month"
            value={selectedMonth}
            onChange={(event) => onSelectedMonthChange(event.target.value)}
            className="rounded-2xl border border-slate-200 bg-[#f5efe6] px-4 py-3 text-sm font-semibold text-[#24396e] outline-none"
          />
          <button
            type="button"
            onClick={() => setShowSummary((current) => !current)}
            className="min-h-12 rounded-2xl bg-[#24396e] px-5 py-3 text-sm font-bold text-white hover:bg-[#1b2c57]"
          >
            {showSummary ? "Ocultar consolidado" : "Ver consolidado"}
          </button>
        </div>
      </div>

      {showSummary && (
        <div className="mt-5 grid gap-3 md:grid-cols-4">
          <div className="rounded-3xl bg-[#24396e] p-4 text-white">
            <p className="text-sm text-white/70">Total esperado</p>
            <p className="mt-1 text-2xl font-black">{formatCurrency(summary.expected)}</p>
          </div>
          <div className="rounded-3xl bg-[#24396e] p-4 text-white">
            <p className="text-sm text-white/70">Total pagado</p>
            <p className="mt-1 text-2xl font-black">{formatCurrency(summary.paid)}</p>
          </div>
          <div className="rounded-3xl bg-[#24396e] p-4 text-white">
            <p className="text-sm text-white/70">Pendiente</p>
            <p className="mt-1 text-2xl font-black">{formatCurrency(summary.pending)}</p>
          </div>
          <div className="rounded-3xl bg-[#24396e] p-4 text-white">
            <p className="text-sm text-white/70">Al día / pendientes</p>
            <p className="mt-1 text-2xl font-black">
              {summary.upToDate} / {summary.pendingStudents}
            </p>
          </div>
          <div className="rounded-3xl border border-slate-200 bg-[#f5efe6] p-4 md:col-span-4">
            <p className="text-sm font-bold text-[#24396e]/70">
              Becas 100%: {summary.fullScholarships} · Estudiantes en Beca 2x1: {summary.twoForOneStudents}
            </p>
          </div>
        </div>
      )}

      <div className="mt-5 grid gap-3">
        {students.map((student) => {
          const record = tuitionRecords[student] || {
            tuition_type: "normal",
            paid: false,
            amount_paid: 0,
          };

          const expectedAmount = tuitionTypes[record.tuition_type]?.amount || 0;
          const paidAmount = Number(record.amount_paid || 0);
          const isUpToDate = record.tuition_type === "full_scholarship" || record.paid || paidAmount >= expectedAmount;

          return (
            <div key={student} className="rounded-3xl border border-slate-200 bg-[#f5efe6] p-4">
              <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                <div>
                  <p className="text-lg font-black text-[#24396e]">{student}</p>
                  <p className={`mt-1 text-sm font-bold ${isUpToDate ? "text-green-700" : "text-red-700"}`}>
                    {isUpToDate ? "Al día" : "Pendiente"}
                  </p>
                </div>

                <div className="grid gap-3 sm:grid-cols-3 lg:min-w-[620px]">
                  <select
                    value={record.tuition_type}
                    onChange={(event) => updateStudentTuition(student, { tuition_type: event.target.value })}
                    className="min-h-12 rounded-2xl border border-slate-200 bg-[#f5efe6] px-3 py-3 text-sm font-semibold text-[#24396e] outline-none"
                  >
                    <option value="normal">Mensualidad normal</option>
                    <option value="two_for_one">Beca 2x1</option>
                    <option value="full_scholarship">Beca 100%</option>
                  </select>

                  <input
                    type="number"
                    min="0"
                    value={record.amount_paid || 0}
                    disabled={record.tuition_type === "full_scholarship"}
                    onChange={(event) =>
                      updateStudentTuition(student, {
                        amount_paid: Number(event.target.value),
                        paid: Number(event.target.value) >= expectedAmount,
                      })
                    }
                    className="min-h-12 rounded-2xl border border-slate-200 bg-[#f5efe6] px-3 py-3 text-sm font-semibold text-[#24396e] outline-none disabled:opacity-60"
                  />

                  <button
                    type="button"
                    onClick={() => updateStudentTuition(student, { paid: !isUpToDate })}
                    className={`rounded-2xl px-4 py-3 text-sm font-bold ${
                      isUpToDate
                        ? "border border-[#24396e]/20 text-[#24396e] hover:bg-[#e8e0d4]"
                        : "bg-[#24396e] text-white hover:bg-[#1b2c57]"
                    }`}
                  >
                    {isUpToDate ? "Marcar pendiente" : "Marcar pagado"}
                  </button>
                </div>
              </div>

              <p className="mt-3 text-xs font-semibold text-[#24396e]/70">
                Esperado: {formatCurrency(expectedAmount)} · Pagado: {formatCurrency(paidAmount)}
              </p>
            </div>
          );
        })}
      </div>
    </section>
  );
}

function Dashboard({
  students,
  attendance,
  attendanceHistory,
  tuitionRecords,
  selectedDateLabel,
  selectedDayData,
  onOpenTab,
}) {
  const tuitionSummary = useMemo(() => calculateTuitionSummary(students, tuitionRecords), [students, tuitionRecords]);

  const todayAttendanceCount = useMemo(() => {
    return Object.values(attendance).reduce((total, list) => total + list.length, 0);
  }, [attendance]);

  const completedSessions = useMemo(() => {
    return Object.values(attendanceHistory).filter((attendees) => attendees.length > 0);
  }, [attendanceHistory]);

  const averageAttendance = useMemo(() => {
    if (students.length === 0 || completedSessions.length === 0) return 0;

    const totalPossibleAttendances = students.length * completedSessions.length;
    const totalActualAttendances = completedSessions.reduce((total, attendees) => total + attendees.length, 0);

    return Math.round((totalActualAttendances / totalPossibleAttendances) * 100);
  }, [students, completedSessions]);

  const dashboardCards = [
    {
      label: "Estudiantes activos",
      value: students.length,
      detail: "registrados en la base de datos",
    },
    {
      label: "Asistencias fecha seleccionada",
      value: todayAttendanceCount,
      detail: selectedDateLabel,
    },
    {
      label: "Promedio de asistencia",
      value: `${averageAttendance}%`,
      detail: "sobre clases con registros históricos",
    },
    {
      label: "Pagos pendientes",
      value: tuitionSummary.pendingStudents,
      detail: `${formatCurrency(tuitionSummary.pending)} pendientes este mes`,
    },
  ];

  return (
    <section className="rounded-[1.5rem] border border-white bg-[#f5efe6]/70 p-4 shadow-sm sm:rounded-[2rem] sm:p-6">
      <div className="mb-6">
        <h2 className="text-2xl font-black sm:text-3xl">Dashboard</h2>
        <p className="mt-2 text-sm text-[#24396e]/70">
          Vista rápida del estado general del dojo.
        </p>
      </div>

      <div className="grid gap-3 sm:gap-4 md:grid-cols-2 xl:grid-cols-4">
        {dashboardCards.map((card) => (
          <div key={card.label} className="rounded-2xl bg-[#24396e] p-4 text-white shadow-sm sm:rounded-3xl sm:p-5">
            <p className="text-sm font-semibold text-white/70">{card.label}</p>
            <p className="mt-2 text-3xl font-black sm:text-4xl">{card.value}</p>
            <p className="mt-2 text-xs font-medium text-white/70">{card.detail}</p>
          </div>
        ))}
      </div>

      <div className="mt-5 grid gap-3 sm:mt-6 sm:gap-4 lg:grid-cols-2">
        <div className="rounded-2xl border border-slate-200 bg-[#f5efe6] p-4 sm:rounded-3xl sm:p-5">
          <h3 className="text-xl font-black text-[#24396e]">Clases de la fecha seleccionada</h3>
          <p className="mt-1 text-sm font-semibold text-[#24396e]/70">{selectedDateLabel}</p>

          {selectedDayData.classes.length === 0 ? (
            <p className="mt-4 rounded-2xl border border-dashed border-[#24396e]/20 p-4 text-sm text-[#24396e]/70">
              No hay clases programadas para esta fecha.
            </p>
          ) : (
            <div className="mt-4 grid gap-2">
              {selectedDayData.classes.map((classItem) => (
                <div key={classItem.id} className="rounded-2xl border border-[#24396e]/10 p-4">
                  <p className="font-black text-[#24396e]">{classItem.name}</p>
                  <p className="text-sm font-semibold text-[#24396e]/70">{classItem.time}</p>
                  <p className="mt-1 text-xs font-semibold text-[#24396e]/60">
                    Registrados: {(attendance[classItem.id] || []).length}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="rounded-2xl border border-slate-200 bg-[#f5efe6] p-4 sm:rounded-3xl sm:p-5">
          <h3 className="text-xl font-black text-[#24396e]">Accesos rápidos</h3>
          <p className="mt-1 text-sm text-[#24396e]/70">Ir directo a la tarea que necesitas.</p>

          <div className="mt-4 grid gap-3">
            <button
              type="button"
              onClick={() => onOpenTab("asistencia")}
              className="rounded-2xl bg-[#24396e] px-4 py-3 text-left text-sm font-bold text-white hover:bg-[#1b2c57]"
            >
              Tomar asistencia
            </button>
            <button
              type="button"
              onClick={() => onOpenTab("operacion")}
              className="rounded-2xl border border-[#24396e]/20 px-4 py-3 text-left text-sm font-bold text-[#24396e] hover:bg-[#e8e0d4]"
            >
              Gestionar estudiantes y asistencia
            </button>
            <button
              type="button"
              onClick={() => onOpenTab("admin")}
              className="rounded-2xl border border-[#24396e]/20 px-4 py-3 text-left text-sm font-bold text-[#24396e] hover:bg-[#e8e0d4]"
            >
              Revisar mensualidades
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}

function AttendanceStats({ students, attendanceHistory }) {
  const [selectedStudent, setSelectedStudent] = useState(students[0] || "");

  const activeSelectedStudent = students.includes(selectedStudent) ? selectedStudent : students[0] || "";

  const classTypes = useMemo(() => {
    return [...new Set(weeklySchedule.flatMap((day) => day.classes.map((classItem) => classItem.name)))];
  }, []);

  const classSessions = useMemo(() => {
    return weeklySchedule.flatMap((day) =>
      day.classes.map((classItem) => ({
        ...classItem,
        day: day.day,
      }))
    );
  }, []);

  const completedSessions = useMemo(() => {
    return Object.entries(attendanceHistory)
      .map(([key, attendees]) => {
        const classId = key.split("|")[1];
        const classInfo = classSessions.find((classItem) => classItem.id === classId);

        return {
          key,
          attendees,
          classInfo,
        };
      })
      .filter((session) => session.classInfo && session.attendees.length > 0);
  }, [attendanceHistory, classSessions]);

  function calculatePercentage(sessions) {
    if (sessions.length === 0) return 0;

    const attendedCount = sessions.filter((session) => session.attendees.includes(activeSelectedStudent)).length;
    return Math.round((attendedCount / sessions.length) * 100);
  }

  const generalPercentage = calculatePercentage(completedSessions);

  if (students.length === 0) {
    return (
      <section className="mb-5 rounded-[1.5rem] border border-white bg-[#f5efe6]/70 p-4 shadow-sm sm:mb-6 sm:rounded-[2rem] sm:p-6">
        <h2 className="text-xl font-black sm:text-2xl">Porcentaje de asistencia</h2>
        <p className="mt-1 text-sm text-[#24396e]/70">Agrega estudiantes para poder calcular porcentajes de asistencia.</p>
      </section>
    );
  }

  return (
    <section className="mb-5 rounded-[1.5rem] border border-white bg-[#f5efe6]/70 p-4 shadow-sm sm:mb-6 sm:rounded-[2rem] sm:p-6">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <h2 className="text-xl font-black sm:text-2xl">Porcentaje de asistencia</h2>
          <p className="mt-1 text-sm text-[#24396e]/70">Calculado sobre todo el historial guardado en Supabase.</p>
        </div>

        <select
          value={activeSelectedStudent}
          onChange={(event) => setSelectedStudent(event.target.value)}
          className="rounded-2xl border border-slate-200 bg-[#f5efe6] px-4 py-3 text-sm font-semibold text-[#24396e] outline-none"
        >
          {students.map((student) => (
            <option key={student} value={student}>
              {student}
            </option>
          ))}
        </select>
      </div>

      <div className="mt-5 rounded-3xl bg-[#24396e] p-5 text-white">
        <p className="text-lg font-bold">
          {activeSelectedStudent} asistió un {generalPercentage}% de las clases a la fecha.
        </p>
        <p className="mt-1 text-sm text-white/70">Asistencia general de todas las clases registradas históricamente.</p>
      </div>

      <div className="mt-4 grid gap-3 md:grid-cols-3">
        {classTypes.map((classType) => {
          const sessionsForClass = completedSessions.filter((session) => session.classInfo.name === classType);
          const percentage = calculatePercentage(sessionsForClass);

          return (
            <div key={classType} className="rounded-3xl border border-slate-200 bg-[#f5efe6] p-4">
              <p className="text-sm font-bold text-[#24396e]/70">{classType}</p>
              <p className="mt-2 text-3xl font-black text-[#24396e]">{percentage}%</p>
              <p className="mt-1 text-xs text-[#24396e]/70">
                {activeSelectedStudent} asistió un {percentage}% de las clases de {classType} a la fecha.
              </p>
            </div>
          );
        })}
      </div>
    </section>
  );
}

function ClassCard({ students, classItem, attendance, expandedClassId, setExpandedClassId, onToggleStudent }) {
  const isExpanded = expandedClassId === classItem.id;
  const attendees = attendance[classItem.id] || [];

  return (
    <article className="rounded-2xl border border-slate-200 bg-[#f5efe6] p-4 shadow-sm sm:rounded-3xl sm:p-5">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h3 className="text-xl font-bold text-[#24396e]">{classItem.name}</h3>
          <p className="mt-1 text-sm font-medium text-[#24396e]/70">{classItem.time}</p>
        </div>

        <button
          type="button"
          onClick={() => setExpandedClassId(isExpanded ? null : classItem.id)}
          className={`min-h-12 rounded-2xl px-4 py-3 text-sm font-semibold transition ${
            isExpanded
              ? "bg-[#f5efe6] text-[#24396e] hover:bg-[#e8e0d4]"
              : "bg-[#24396e] text-white hover:bg-[#1b2c57]"
          }`}
        >
          {isExpanded ? "Cerrar lista ↑" : "Tomar asistencia ↓"}
        </button>
      </div>

      {attendees.length > 0 && (
        <div className="mt-5 rounded-3xl bg-[#f5efe6] p-4">
          <p className="mb-3 text-sm font-bold text-[#24396e]">Asistieron: {attendees.length}</p>
          <div className="flex flex-wrap gap-2">
            {attendees.map((student) => (
              <span key={student} className="rounded-full bg-[#f5efe6] px-3 py-2 text-sm font-medium text-[#24396e] shadow-sm">
                {student}
              </span>
            ))}
          </div>
        </div>
      )}

      {isExpanded && (
        <StudentPicker students={students} classId={classItem.id} attendance={attendance} onToggleStudent={onToggleStudent} />
      )}
    </article>
  );
}

export default function DojoAttendanceApp() {
  const [students, setStudents] = useState(initialStudents);
  const [weekOffset, setWeekOffset] = useState(0);
  const [selectedDay, setSelectedDay] = useState(getTodayDayName());
  const [expandedClassId, setExpandedClassId] = useState(null);
  const [attendance, setAttendance] = useState({});
  const [attendanceHistory, setAttendanceHistory] = useState({});
  const [syncStatus, setSyncStatus] = useState("Conectando con Supabase...");
  const [tuitionRecords, setTuitionRecords] = useState({});
  const [selectedMonth, setSelectedMonth] = useState(new Date().toISOString().slice(0, 7));
  const [isUsingSupabase, setIsUsingSupabase] = useState(false);
  const [activeTab, setActiveTab] = useState("dashboard");
  const [session, setSession] = useState(null);
  const [userRole, setUserRole] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [loginError, setLoginError] = useState("");

  const formattedTodayDate = getFormattedTodayDate();
  const weekDates = getWeekDates(weekOffset);
  const selectedDayInfo = weekDates.find((dayInfo) => dayInfo.day === selectedDay) || weekDates[0];
  const selectedDate = selectedDayInfo.dateKey;
  const selectedDateLabel = selectedDayInfo.fullLabel;
  const selectedDayData = weeklySchedule.find((day) => day.day === selectedDay) || weeklySchedule[0];

  useEffect(() => {
    initializeAuth();

    const { data: authListener } = supabase.auth.onAuthStateChange((_event, currentSession) => {
      setSession(currentSession);
      if (currentSession?.user) loadUserRole(currentSession.user.id);
      else setUserRole(null);
    });

    return () => {
      authListener?.subscription?.unsubscribe?.();
    };
  }, []);

  useEffect(() => {
    if (!session) return;
    loadSupabaseData();
  }, [session, selectedDate, selectedMonth]);

  useEffect(() => {
    if (userRole !== "admin" && activeTab === "admin") {
      setActiveTab("dashboard");
    }
  }, [userRole, activeTab]);

  const totalAttendance = useMemo(() => {
    return Object.values(attendance).reduce((total, list) => total + list.length, 0);
  }, [attendance]);

  const navigationTabs = useMemo(() => {
    const tabs = [
      { key: "dashboard", label: "Dashboard", mobileLabel: "Inicio" },
      { key: "asistencia", label: "Control de Asistencia", mobileLabel: "Asistencia" },
      { key: "operacion", label: "Operación del Dojo", mobileLabel: "Dojo" },
    ];

    if (userRole === "admin") {
      tabs.push({ key: "admin", label: "Administración", mobileLabel: "Admin" });
    }

    return tabs;
  }, [userRole]);

  async function initializeAuth() {
    const { data } = await supabase.auth.getSession();
    const currentSession = data?.session || null;
    setSession(currentSession);

    if (currentSession?.user) {
      await loadUserRole(currentSession.user.id);
    }

    setAuthLoading(false);
  }

  async function loadUserRole(userId) {
    const { data, error } = await supabase
      .from("profiles")
      .select("role")
      .eq("id", userId)
      .single();

    if (error || !data?.role) {
      setUserRole("instructor");
      return;
    }

    setUserRole(data.role);
  }

  async function signIn(email, password) {
    setLoginError("");
    const { error } = await supabase.auth.signInWithPassword({ email, password });

    if (error) {
      setLoginError("No se pudo iniciar sesión. Revisa el correo y la contraseña.");
    }
  }

  async function signOut() {
    await supabase.auth.signOut();
    setSession(null);
    setUserRole(null);
    setActiveTab("dashboard");
  }

  async function loadSupabaseData() {
    const { data: studentRows, error: studentError } = await supabase
      .from("students")
      .select("name")
      .order("name", { ascending: true });

    if (studentError) {
      setSyncStatus("Modo local: Supabase no permitió leer estudiantes. Revisa las políticas RLS.");
      setIsUsingSupabase(false);
      return;
    }

    const { data: attendanceRows, error: attendanceError } = await supabase
      .from("attendance")
      .select("student_name, class_id, date")
      .eq("date", selectedDate);

    if (attendanceError) {
      setSyncStatus("Modo local: Supabase no permitió leer asistencias. Revisa las políticas RLS.");
      setIsUsingSupabase(false);
      return;
    }

    setStudents(studentRows.length > 0 ? studentRows.map((student) => student.name) : []);
    setAttendance(buildAttendanceMap(attendanceRows || []));

    const { data: historyRows, error: historyError } = await supabase
      .from("attendance")
      .select("student_name, class_id, date");

    if (historyError) {
      setSyncStatus("Modo local: Supabase no permitió leer el historial. Revisa las políticas RLS.");
      setIsUsingSupabase(false);
      return;
    }

    setAttendanceHistory(buildAttendanceHistory(historyRows || []));

    const { data: tuitionRows, error: tuitionError } = await supabase
      .from("tuition_payments")
      .select("student_name, month, tuition_type, paid, amount_paid")
      .eq("month", selectedMonth);

    if (!tuitionError) {
      setTuitionRecords(
        (tuitionRows || []).reduce((map, record) => {
          map[record.student_name] = record;
          return map;
        }, {})
      );
    }

    setSyncStatus("Conectado a Supabase. Los cambios se guardan en la base de datos.");
    setIsUsingSupabase(true);
  }

  async function addStudent(studentName) {
    const alreadyExists = students.some((student) => student.toLowerCase() === studentName.toLowerCase());
    if (alreadyExists) return;

    setStudents((currentStudents) => [...currentStudents, studentName].sort((a, b) => a.localeCompare(b)));

    if (!isUsingSupabase) return;

    const { error } = await supabase.from("students").insert([{ name: studentName }]);
    if (error) {
      setSyncStatus("No se pudo guardar el estudiante en Supabase. Revisa permisos RLS.");
      setStudents((currentStudents) => currentStudents.filter((student) => student !== studentName));
    }
  }

  async function deleteStudent(studentName) {
    const previousStudents = students;
    const previousAttendance = attendance;
    const previousHistory = attendanceHistory;

    setStudents((currentStudents) => currentStudents.filter((student) => student !== studentName));
    setAttendance((currentAttendance) => {
      const updatedAttendance = {};

      Object.entries(currentAttendance).forEach(([classId, classAttendance]) => {
        updatedAttendance[classId] = classAttendance.filter((student) => student !== studentName);
      });

      return updatedAttendance;
    });

    setAttendanceHistory((currentHistory) => {
      const updatedHistory = {};

      Object.entries(currentHistory).forEach(([sessionKey, sessionAttendance]) => {
        updatedHistory[sessionKey] = sessionAttendance.filter((student) => student !== studentName);
      });

      return updatedHistory;
    });

    if (!isUsingSupabase) return;

    const { error: attendanceError } = await supabase.from("attendance").delete().eq("student_name", studentName);
    const { error: tuitionError } = await supabase.from("tuition_payments").delete().eq("student_name", studentName);
    const { error: studentError } = await supabase.from("students").delete().eq("name", studentName);

    if (attendanceError || tuitionError || studentError) {
      setSyncStatus("No se pudo borrar el estudiante en Supabase. Revisa permisos RLS.");
      setStudents(previousStudents);
      setAttendance(previousAttendance);
      setAttendanceHistory(previousHistory);
      loadSupabaseData();
    }
  }

  async function saveTuition(studentName, record) {
    setTuitionRecords((currentRecords) => ({
      ...currentRecords,
      [studentName]: record,
    }));

    if (!isUsingSupabase) return;

    const { error } = await supabase.from("tuition_payments").upsert(
      [
        {
          student_name: studentName,
          month: selectedMonth,
          tuition_type: record.tuition_type,
          paid: record.paid,
          amount_paid: record.amount_paid,
        },
      ],
      { onConflict: "student_name,month" }
    );

    if (error) {
      setSyncStatus("No se pudo guardar la mensualidad. Revisa si existe la tabla tuition_payments y sus políticas RLS.");
      loadSupabaseData();
    }
  }

  async function toggleStudent(classId, student) {
    const currentClassList = attendance[classId] || [];
    const studentIsSelected = currentClassList.includes(student);
    const previousAttendance = attendance;
    const previousHistory = attendanceHistory;

    setAttendance((currentAttendance) => ({
      ...currentAttendance,
      [classId]: studentIsSelected
        ? currentClassList.filter((name) => name !== student)
        : [...currentClassList, student],
    }));

    const historyKey = `${selectedDate}|${classId}`;
    setAttendanceHistory((currentHistory) => {
      const currentSessionList = currentHistory[historyKey] || [];

      return {
        ...currentHistory,
        [historyKey]: studentIsSelected
          ? currentSessionList.filter((name) => name !== student)
          : [...currentSessionList, student],
      };
    });

    if (!isUsingSupabase) return;

    const deleteQuery = supabase
      .from("attendance")
      .delete()
      .eq("student_name", student)
      .eq("class_id", classId)
      .eq("date", selectedDate);

    const { error } = studentIsSelected
      ? await deleteQuery
      : await supabase.from("attendance").insert([
          {
            student_name: student,
            class_id: classId,
            date: selectedDate,
          },
        ]);

    if (error) {
      setSyncStatus("No se pudo sincronizar la asistencia. Revisa permisos RLS.");
      setAttendance(previousAttendance);
      setAttendanceHistory(previousHistory);
      loadSupabaseData();
    }
  }

  if (authLoading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#f5efe6] p-4 text-[#24396e]">
        <p className="rounded-2xl border border-[#24396e]/20 px-4 py-3 text-sm font-bold">Cargando acceso...</p>
      </main>
    );
  }

  if (!session) {
    return <LoginScreen onSignIn={signIn} loginError={loginError} />;
  }

  return (
    <main className="min-h-screen bg-gradient-to-br from-[#f5efe6] via-[#f5efe6] to-[#f5efe6] px-3 pb-28 pt-4 text-[#24396e] sm:p-8">
      <div className="mx-auto max-w-6xl">
        <header className="mb-4 rounded-[1.5rem] bg-[#f5efe6] p-4 shadow-sm sm:mb-6 sm:rounded-[2rem] sm:p-8">
          <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <h1 className="text-3xl font-black tracking-tight sm:text-5xl">Asistencia Ishinkan Budo</h1>

              <p className="mt-3 max-w-2xl text-sm leading-6 text-[#24396e]/80 sm:text-base sm:leading-7">
                Bienvenidos, hoy es {formattedTodayDate}. En esta App gestionaremos la asistencia de los estudiantes, su frecuencia en la asistencia y las mensualidades.
              </p>
              <div className="mt-3 grid gap-2 sm:grid-cols-[1fr_auto] sm:items-center">
                <p className="rounded-2xl border border-[#24396e]/20 px-3 py-2 text-xs font-semibold text-[#24396e]/80 sm:px-4 sm:py-3 sm:text-sm">
                  {syncStatus}
                </p>
                <button
                  type="button"
                  onClick={signOut}
                  className="min-h-10 rounded-2xl border border-[#24396e]/20 px-4 py-2 text-xs font-black text-[#24396e] hover:bg-[#e8e0d4]"
                >
                  Salir · {userRole === "admin" ? "Admin" : "Instructor"}
                </button>
              </div>
            </div>

            <div className="rounded-[1.5rem] bg-[#24396e] p-4 text-white shadow-sm sm:rounded-[2rem] sm:p-5">
              <p className="text-sm font-medium text-white/70">Registros visibles en la fecha seleccionada</p>
              <p className="mt-1 text-4xl font-black sm:text-5xl">{totalAttendance}</p>
            </div>
          </div>
        </header>

        <div className="mb-5 hidden gap-2 rounded-2xl bg-[#f5efe6] p-2 shadow-sm sm:flex">
          {navigationTabs.map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setActiveTab(tab.key)}
              className={`flex-1 rounded-xl px-4 py-3 text-sm font-bold transition ${
                activeTab === tab.key ? "bg-[#24396e] text-white" : "text-[#24396e] hover:bg-[#e8e0d4]"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {activeTab === "dashboard" && (
          <Dashboard
            students={students}
            attendance={attendance}
            attendanceHistory={attendanceHistory}
            tuitionRecords={tuitionRecords}
            selectedDateLabel={selectedDateLabel}
            selectedDayData={selectedDayData}
            onOpenTab={setActiveTab}
          />
        )}

        {activeTab === "asistencia" && (
          <>
            <div className="mb-4 grid grid-cols-2 gap-3 sm:flex sm:items-center sm:justify-between">
              <button
                type="button"
                onClick={() => {
                  setWeekOffset((currentOffset) => currentOffset - 1);
                  setExpandedClassId(null);
                }}
                className="min-h-12 rounded-2xl border border-[#24396e]/20 px-4 py-3 text-sm font-bold text-[#24396e] hover:bg-[#e8e0d4]"
              >
                ← Semana anterior
              </button>

              <div className="col-span-2 order-first text-center sm:order-none sm:col-span-1">
                <p className="text-sm font-bold text-[#24396e]/70">Semana seleccionada</p>
                <p className="text-lg font-black text-[#24396e]">
                  {weekDates[0].label} - {weekDates[6].label}
                </p>
              </div>

              <button
                type="button"
                onClick={() => {
                  setWeekOffset((currentOffset) => currentOffset + 1);
                  setExpandedClassId(null);
                }}
                className="min-h-12 rounded-2xl border border-[#24396e]/20 px-4 py-3 text-sm font-bold text-[#24396e] hover:bg-[#e8e0d4]"
              >
                Semana siguiente →
              </button>
            </div>

            {weekOffset !== 0 && (
              <button
                type="button"
                onClick={() => {
                  setWeekOffset(0);
                  setSelectedDay(getTodayDayName());
                  setExpandedClassId(null);
                }}
                className="mb-4 min-h-12 w-full rounded-2xl bg-[#24396e] px-4 py-3 text-sm font-bold text-white hover:bg-[#1b2c57]"
              >
                Volver a la semana actual
              </button>
            )}

            <section className="mb-5 grid grid-cols-2 gap-2 sm:mb-6 sm:grid-cols-2 sm:gap-3 lg:grid-cols-7">
              {weekDates.map((dayInfo) => {
                const day = weeklySchedule.find((scheduleDay) => scheduleDay.day === dayInfo.day);
                if (!day) return null;

                const isSelected = selectedDay === day.day;
                const hasClasses = day.classes.length > 0;

                return (
                  <button
                    key={day.day}
                    type="button"
                    onClick={() => {
                      setSelectedDay(day.day);
                      setExpandedClassId(null);
                    }}
                    className={`min-h-24 rounded-2xl border p-3 text-left transition sm:rounded-3xl sm:p-4 ${
                      isSelected
                        ? "border-[#24396e] bg-[#24396e] text-white shadow-md"
                        : "border-slate-200 bg-[#f5efe6] text-[#24396e] shadow-sm hover:bg-[#f5efe6]"
                    }`}
                  >
                    <p className="font-bold">{day.day}</p>
                    <p className={isSelected ? "text-xs font-semibold text-white/70" : "text-xs font-semibold text-[#24396e]/60"}>
                      {dayInfo.label}
                    </p>
                    <p className={`mt-1 text-sm ${isSelected ? "text-white/70" : "text-[#24396e]/70"}`}>
                      {hasClasses ? `${day.classes.length} clase${day.classes.length > 1 ? "s" : ""}` : "Sin clases"}
                    </p>
                  </button>
                );
              })}
            </section>

            <section className="rounded-[1.5rem] border border-white bg-[#f5efe6]/70 p-4 shadow-sm sm:rounded-[2rem] sm:p-6">
              <div className="mb-5">
                <h2 className="text-2xl font-black sm:text-3xl">{selectedDay}</h2>
                <p className="mt-1 text-base font-bold text-[#24396e]/80">{selectedDateLabel}</p>
              </div>

              {selectedDayData.classes.length === 0 ? (
                <div className="rounded-3xl border border-dashed border-slate-300 bg-[#f5efe6] p-10 text-center text-[#24396e]/70">
                  No hay clases este día.
                </div>
              ) : (
                <div className="grid gap-3 sm:gap-4 lg:grid-cols-2">
                  {selectedDayData.classes.map((classItem) => (
                    <ClassCard
                      key={classItem.id}
                      students={students}
                      classItem={classItem}
                      attendance={attendance}
                      expandedClassId={expandedClassId}
                      setExpandedClassId={setExpandedClassId}
                      onToggleStudent={toggleStudent}
                    />
                  ))}
                </div>
              )}
            </section>
          </>
        )}

        {activeTab === "operacion" && (
          <div className="mt-6">
            <StudentManager students={students} onAddStudent={addStudent} onDeleteStudent={deleteStudent} />
            <AttendanceStats students={students} attendanceHistory={attendanceHistory} />
          </div>
        )}

        {userRole === "admin" && activeTab === "admin" && (
          <div className="mt-6">
            <TuitionManager
              students={students}
              tuitionRecords={tuitionRecords}
              selectedMonth={selectedMonth}
              onSelectedMonthChange={setSelectedMonth}
              onSaveTuition={saveTuition}
            />
          </div>
        )}
      </div>
        <nav className="fixed inset-x-3 bottom-3 z-40 rounded-2xl border border-[#24396e]/10 bg-[#f5efe6]/95 p-2 shadow-2xl backdrop-blur sm:hidden">
          <div className="grid grid-cols-4 gap-1">
            {navigationTabs.map((tab) => (
              <button
                key={tab.key}
                type="button"
                onClick={() => setActiveTab(tab.key)}
                className={`rounded-xl px-2 py-3 text-xs font-black transition ${
                  activeTab === tab.key ? "bg-[#24396e] text-white" : "text-[#24396e]"
                }`}
              >
                {tab.mobileLabel || tab.label}
              </button>
            ))}
          </div>
        </nav>
      </main>
  );
}