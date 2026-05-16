const API_BASE = '/api';

document.addEventListener('DOMContentLoaded', () => {
    initTabs();
    loadAllData();
    document.getElementById('appointment-date').min = new Date().toISOString().split('T')[0];
    document.getElementById('followup-date').min = new Date().toISOString().split('T')[0];
});

function initTabs() {
    document.querySelectorAll('.tab-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
            document.querySelectorAll('.tab-content').forEach(c => c.classList.remove('active'));
            btn.classList.add('active');
            document.getElementById(btn.dataset.tab).classList.add('active');
        });
    });
}

async function loadAllData() {
    await Promise.all([
        loadPets(),
        loadDoctors(),
        loadSchedules(),
        loadAppointments(),
        loadDiagnoses(),
        loadMedicines(),
        loadBills(),
        loadReminders(),
        loadDashboardStats()
    ]);
    populateSelects();
}

async function apiRequest(url, options = {}) {
    try {
        const response = await fetch(url, {
            headers: { 'Content-Type': 'application/json' },
            ...options
        });
        return await response.json();
    } catch (error) {
        console.error('API Error:', error);
        return null;
    }
}

function closeModal(modalId) {
    document.getElementById(modalId).classList.remove('show');
}

function showModal(modalId) {
    document.getElementById(modalId).classList.add('show');
}

async function loadPets() {
    const pets = await apiRequest(`${API_BASE}/pets`);
    const container = document.getElementById('pets-list');
    container.innerHTML = pets.map(pet => `
        <div class="card">
            <h4>🐾 ${pet.name}</h4>
            <p><strong>品种:</strong> ${pet.breed}</p>
            <p><strong>年龄:</strong> ${pet.age}岁</p>
            <p><strong>体重:</strong> ${pet.weight}kg</p>
            <p><strong>主人:</strong> ${pet.owner_name}</p>
            <p><strong>电话:</strong> ${pet.owner_phone}</p>
            ${pet.vaccines && pet.vaccines.length ? 
                `<p><strong>疫苗:</strong> ${pet.vaccines.map(v => `${v.type}(${v.date})`).join(', ')}</p>` : ''}
            <div class="card-actions">
                <button class="btn btn-small btn-primary" onclick="editPet(${pet.id})">编辑</button>
                <button class="btn btn-small btn-danger" onclick="deletePet(${pet.id})">删除</button>
            </div>
        </div>
    `).join('');
}

function showPetModal() {
    document.getElementById('pet-modal-title').textContent = '添加宠物';
    document.getElementById('pet-form').reset();
    document.getElementById('pet-id').value = '';
    document.getElementById('vaccines-list').innerHTML = '';
    showModal('pet-modal');
}

async function editPet(petId) {
    const pets = await apiRequest(`${API_BASE}/pets`);
    const pet = pets.find(p => p.id === petId);
    if (pet) {
        document.getElementById('pet-modal-title').textContent = '编辑宠物';
        document.getElementById('pet-id').value = pet.id;
        document.getElementById('pet-name').value = pet.name;
        document.getElementById('pet-breed').value = pet.breed;
        document.getElementById('pet-age').value = pet.age;
        document.getElementById('pet-weight').value = pet.weight;
        document.getElementById('owner-name').value = pet.owner_name;
        document.getElementById('owner-phone').value = pet.owner_phone;
        
        const vaccinesList = document.getElementById('vaccines-list');
        vaccinesList.innerHTML = '';
        if (pet.vaccines) {
            pet.vaccines.forEach(vaccine => {
                addVaccineRow(vaccine.type, vaccine.date);
            });
        }
        showModal('pet-modal');
    }
}

function addVaccineRow(type = '', date = '') {
    const row = document.createElement('div');
    row.className = 'vaccine-row';
    row.innerHTML = `
        <input type="text" placeholder="疫苗类型" value="${type}" required>
        <input type="date" value="${date}" required>
        <button type="button" class="btn btn-small btn-danger" onclick="this.parentElement.remove()">删除</button>
    `;
    document.getElementById('vaccines-list').appendChild(row);
}

async function savePet(event) {
    event.preventDefault();
    const petId = document.getElementById('pet-id').value;
    const vaccines = [];
    document.querySelectorAll('#vaccines-list .vaccine-row').forEach(row => {
        const inputs = row.querySelectorAll('input');
        vaccines.push({ type: inputs[0].value, date: inputs[1].value });
    });

    const petData = {
        name: document.getElementById('pet-name').value,
        breed: document.getElementById('pet-breed').value,
        age: parseFloat(document.getElementById('pet-age').value),
        weight: parseFloat(document.getElementById('pet-weight').value),
        owner_name: document.getElementById('owner-name').value,
        owner_phone: document.getElementById('owner-phone').value,
        vaccines: vaccines
    };

    if (petId) {
        await apiRequest(`${API_BASE}/pets/${petId}`, {
            method: 'PUT',
            body: JSON.stringify(petData)
        });
    } else {
        await apiRequest(`${API_BASE}/pets`, {
            method: 'POST',
            body: JSON.stringify(petData)
        });
    }

    closeModal('pet-modal');
    loadPets();
    loadDashboardStats();
    populateSelects();
}

async function deletePet(petId) {
    if (confirm('确定要删除这只宠物档案吗？')) {
        await apiRequest(`${API_BASE}/pets/${petId}`, { method: 'DELETE' });
        loadPets();
        loadDashboardStats();
        populateSelects();
    }
}

async function loadDoctors() {
    const doctors = await apiRequest(`${API_BASE}/doctors`);
    const container = document.getElementById('doctors-list');
    container.innerHTML = doctors.map(doctor => `
        <div class="card">
            <h4>👨‍⚕️ ${doctor.name}</h4>
            <p><strong>专长:</strong> ${doctor.specialty}</p>
            <p><strong>电话:</strong> ${doctor.phone}</p>
            <div class="card-actions">
                <button class="btn btn-small btn-danger" onclick="deleteDoctor(${doctor.id})">删除</button>
            </div>
        </div>
    `).join('');
}

function showDoctorModal() {
    document.getElementById('doctor-form').reset();
    showModal('doctor-modal');
}

async function saveDoctor(event) {
    event.preventDefault();
    const doctorData = {
        name: document.getElementById('doctor-name').value,
        specialty: document.getElementById('doctor-specialty').value,
        phone: document.getElementById('doctor-phone').value
    };

    await apiRequest(`${API_BASE}/doctors`, {
        method: 'POST',
        body: JSON.stringify(doctorData)
    });

    closeModal('doctor-modal');
    loadDoctors();
    loadDashboardStats();
    populateSelects();
}

async function deleteDoctor(doctorId) {
    if (confirm('确定要删除这位医生吗？')) {
        await apiRequest(`${API_BASE}/doctors/${doctorId}`, { method: 'DELETE' });
        loadDoctors();
        loadDashboardStats();
        populateSelects();
    }
}

async function loadSchedules() {
    const schedules = await apiRequest(`${API_BASE}/schedules`);
    const doctors = await apiRequest(`${API_BASE}/doctors`);
    const doctorMap = {};
    doctors.forEach(d => doctorMap[d.id] = d.name);

    const dayMap = {
        'Monday': '星期一',
        'Tuesday': '星期二',
        'Wednesday': '星期三',
        'Thursday': '星期四',
        'Friday': '星期五',
        'Saturday': '星期六',
        'Sunday': '星期日'
    };

    const container = document.getElementById('schedules-list');
    container.innerHTML = `
        <table>
            <thead>
                <tr>
                    <th>医生</th>
                    <th>星期</th>
                    <th>开始时间</th>
                    <th>结束时间</th>
                </tr>
            </thead>
            <tbody>
                ${schedules.map(s => `
                    <tr>
                        <td>${doctorMap[s.doctor_id] || '未知'}</td>
                        <td>${dayMap[s.day] || s.day}</td>
                        <td>${s.start_time}</td>
                        <td>${s.end_time}</td>
                    </tr>
                `).join('')}
            </tbody>
        </table>
    `;
}

function showScheduleModal() {
    document.getElementById('schedule-form').reset();
    populateDoctorSelect('schedule-doctor');
    showModal('schedule-modal');
}

async function saveSchedule(event) {
    event.preventDefault();
    const scheduleData = {
        doctor_id: parseInt(document.getElementById('schedule-doctor').value),
        day: document.getElementById('schedule-day').value,
        start_time: document.getElementById('schedule-start').value,
        end_time: document.getElementById('schedule-end').value
    };

    await apiRequest(`${API_BASE}/schedules`, {
        method: 'POST',
        body: JSON.stringify(scheduleData)
    });

    closeModal('schedule-modal');
    loadSchedules();
}

async function loadAppointments() {
    const appointments = await apiRequest(`${API_BASE}/appointments`);
    const doctors = await apiRequest(`${API_BASE}/doctors`);
    const pets = await apiRequest(`${API_BASE}/pets`);
    
    const doctorMap = {};
    doctors.forEach(d => doctorMap[d.id] = d.name);
    const petMap = {};
    pets.forEach(p => petMap[p.id] = p.name);

    const container = document.getElementById('appointments-list');
    container.innerHTML = appointments.map(apt => `
        <div class="card">
            <h4>📅 ${apt.date} ${apt.time}</h4>
            <p><strong>医生:</strong> ${doctorMap[apt.doctor_id] || '未知'}</p>
            <p><strong>宠物:</strong> ${petMap[apt.pet_id] || '未知'}</p>
            ${apt.symptoms ? `<p><strong>症状:</strong> ${apt.symptoms}</p>` : ''}
            <div class="card-actions">
                <button class="btn btn-small btn-danger" onclick="deleteAppointment(${apt.id})">取消</button>
            </div>
        </div>
    `).join('');
}

function showAppointmentModal() {
    document.getElementById('appointment-form').reset();
    populateDoctorSelect('appointment-doctor');
    populatePetSelect('appointment-pet');
    document.getElementById('appointment-time').innerHTML = '<option value="">请先选择医生和日期</option>';
    showModal('appointment-modal');
}

async function loadAvailableSlots() {
    const doctorId = document.getElementById('appointment-doctor').value;
    const date = document.getElementById('appointment-date').value;
    const timeSelect = document.getElementById('appointment-time');

    if (!doctorId || !date) {
        timeSelect.innerHTML = '<option value="">请先选择医生和日期</option>';
        return;
    }

    const slots = await apiRequest(`${API_BASE}/available-slots?doctor_id=${doctorId}&date=${date}`);
    if (slots && slots.length) {
        timeSelect.innerHTML = slots.map(s => `<option value="${s}">${s}</option>`).join('');
    } else {
        timeSelect.innerHTML = '<option value="">该日期没有可用时段</option>';
    }
}

async function saveAppointment(event) {
    event.preventDefault();
    const appointmentData = {
        doctor_id: parseInt(document.getElementById('appointment-doctor').value),
        pet_id: parseInt(document.getElementById('appointment-pet').value),
        date: document.getElementById('appointment-date').value,
        time: document.getElementById('appointment-time').value,
        symptoms: document.getElementById('appointment-symptoms').value
    };

    await apiRequest(`${API_BASE}/appointments`, {
        method: 'POST',
        body: JSON.stringify(appointmentData)
    });

    closeModal('appointment-modal');
    loadAppointments();
    loadDashboardStats();
    populateSelects();
}

async function deleteAppointment(aptId) {
    if (confirm('确定要取消这个预约吗？')) {
        await apiRequest(`${API_BASE}/appointments/${aptId}`, { method: 'DELETE' });
        loadAppointments();
        loadDashboardStats();
        populateSelects();
    }
}

async function loadDiagnoses() {
    const diagnoses = await apiRequest(`${API_BASE}/diagnoses`);
    const prescriptions = await apiRequest(`${API_BASE}/prescriptions`);
    const appointments = await apiRequest(`${API_BASE}/appointments`);
    const doctors = await apiRequest(`${API_BASE}/doctors`);
    const pets = await apiRequest(`${API_BASE}/pets`);

    const aptMap = {};
    appointments.forEach(a => aptMap[a.id] = { doctor_id: a.doctor_id, pet_id: a.pet_id });
    const doctorMap = {};
    doctors.forEach(d => doctorMap[d.id] = d.name);
    const petMap = {};
    pets.forEach(p => petMap[p.id] = p.name);

    const container = document.getElementById('diagnoses-list');
    container.innerHTML = diagnoses.map(d => {
        const apt = aptMap[d.appointment_id] || {};
        const diagPrescriptions = prescriptions.filter(p => p.diagnosis_id === d.id);
        
        const prescriptionHtml = diagPrescriptions.map(p => {
            let usageText = '';
            if (p.frequency_per_day && p.dose_amount && p.duration_days) {
                usageText = `每日${p.frequency_per_day}次，每次${p.dose_amount}，共${p.duration_days}天`;
                if (p.notes) usageText += `（${p.notes}）`;
            }
            return `<div class="prescription-item">${p.medicine_name} x${p.quantity} ${usageText ? `<br><small>${usageText}</small>` : ''}</div>`;
        }).join('');
        
        return `
            <div class="card">
                <h4>🏥 诊断记录</h4>
                <p><strong>医生:</strong> ${doctorMap[apt.doctor_id] || '未知'}</p>
                <p><strong>宠物:</strong> ${petMap[apt.pet_id] || '未知'}</p>
                <p><strong>主诉:</strong> ${d.chief_complaint}</p>
                <p><strong>检查结果:</strong> ${d.examination}</p>
                <p><strong>诊断:</strong> ${d.diagnosis}</p>
                <p><strong>诊疗费:</strong> ¥${d.fee}</p>
                ${diagPrescriptions.length ? `<div><strong>处方:</strong><div class="prescriptions-list">${prescriptionHtml}</div></div>` : ''}
                ${d.images ? 
                    `<div class="images-container">${d.images.split(',').map(img => `<img src="${img.trim()}" alt="诊断图片">`).join('')}</div>` : ''}
            </div>
        `;
    }).join('');
}

function showDiagnosisModal() {
    document.getElementById('diagnosis-form').reset();
    populateAppointmentSelect('diagnosis-appointment');
    document.getElementById('prescriptions-list').innerHTML = '';
    showModal('diagnosis-modal');
}

function addPrescriptionRow() {
    const medicines = window.medicinesCache || [];
    const row = document.createElement('div');
    row.className = 'prescription-row';
    row.innerHTML = `
        <div class="prescription-main">
            <select class="medicine-select" required>
                <option value="">选择药品</option>
                ${medicines.map(m => `<option value="${m.id}" data-price="${m.price}" data-name="${m.name}">${m.name} - ${m.spec}</option>`).join('')}
            </select>
            <input type="number" class="quantity" placeholder="总数量" min="1" value="1" required>
        </div>
        <div class="prescription-usage">
            <input type="number" class="frequency-per-day" placeholder="每日次数" min="1" value="1" required>
            <input type="text" class="dose-amount" placeholder="每次剂量" value="1片" required>
            <input type="number" class="duration-days" placeholder="疗程天数" min="1" value="7" required>
            <input type="text" class="usage-notes" placeholder="备注说明">
        </div>
        <button type="button" class="btn btn-small btn-danger" onclick="this.parentElement.remove()">删除</button>
    `;
    document.getElementById('prescriptions-list').appendChild(row);
}

async function saveDiagnosis(event) {
    event.preventDefault();
    
    const prescriptionRows = document.querySelectorAll('#prescriptions-list .prescription-row');
    const prescriptions = [];
    prescriptionRows.forEach(row => {
        const select = row.querySelector('.medicine-select');
        const quantity = row.querySelector('.quantity').value;
        const frequencyPerDay = row.querySelector('.frequency-per-day').value;
        const doseAmount = row.querySelector('.dose-amount').value;
        const durationDays = row.querySelector('.duration-days').value;
        const usageNotes = row.querySelector('.usage-notes').value;
        const option = select.options[select.selectedIndex];
        prescriptions.push({
            medicine_id: parseInt(select.value),
            medicine_name: option.dataset.name,
            quantity: parseInt(quantity),
            price: parseFloat(option.dataset.price),
            frequency_per_day: parseInt(frequencyPerDay),
            dose_amount: doseAmount,
            duration_days: parseInt(durationDays),
            notes: usageNotes
        });
    });

    const diagnosisData = {
        appointment_id: parseInt(document.getElementById('diagnosis-appointment').value),
        chief_complaint: document.getElementById('diagnosis-chief-complaint').value,
        examination: document.getElementById('diagnosis-examination').value,
        diagnosis: document.getElementById('diagnosis-diagnosis').value,
        images: document.getElementById('diagnosis-images').value,
        fee: parseFloat(document.getElementById('diagnosis-fee').value),
        prescriptions: prescriptions
    };

    const result = await apiRequest(`${API_BASE}/diagnoses`, {
        method: 'POST',
        body: JSON.stringify(diagnosisData)
    });

    if (result && prescriptions.length) {
        for (const presc of prescriptions) {
            await apiRequest(`${API_BASE}/prescriptions`, {
                method: 'POST',
                body: JSON.stringify({
                    diagnosis_id: result.id,
                    medicine_id: presc.medicine_id,
                    medicine_name: presc.medicine_name,
                    quantity: presc.quantity,
                    price: presc.price,
                    frequency_per_day: presc.frequency_per_day,
                    dose_amount: presc.dose_amount,
                    duration_days: presc.duration_days,
                    notes: presc.notes
                })
            });
        }
    }

    closeModal('diagnosis-modal');
    loadDiagnoses();
    populateSelects();
}

async function loadMedicines() {
    const medicines = await apiRequest(`${API_BASE}/medicines`);
    window.medicinesCache = medicines;
    
    const container = document.getElementById('medicines-list');
    container.innerHTML = `
        <table>
            <thead>
                <tr>
                    <th>药品名称</th>
                    <th>规格</th>
                    <th>用法用量</th>
                    <th>单价</th>
                </tr>
            </thead>
            <tbody>
                ${medicines.map(m => `
                    <tr>
                        <td>${m.name}</td>
                        <td>${m.spec}</td>
                        <td>${m.usage}</td>
                        <td>¥${m.price}</td>
                    </tr>
                `).join('')}
            </tbody>
        </table>
    `;
}

function showMedicineModal() {
    document.getElementById('medicine-form').reset();
    showModal('medicine-modal');
}

async function saveMedicine(event) {
    event.preventDefault();
    const medicineData = {
        name: document.getElementById('medicine-name').value,
        spec: document.getElementById('medicine-spec').value,
        usage: document.getElementById('medicine-usage').value,
        price: parseFloat(document.getElementById('medicine-price').value)
    };

    await apiRequest(`${API_BASE}/medicines`, {
        method: 'POST',
        body: JSON.stringify(medicineData)
    });

    closeModal('medicine-modal');
    loadMedicines();
}

async function loadBills() {
    const bills = await apiRequest(`${API_BASE}/bills`);
    const container = document.getElementById('bills-list');
    container.innerHTML = bills.map(bill => `
        <div class="card">
            <h4>💊 账单 #${bill.id.toString().slice(-6)}</h4>
            <p><strong>宠物:</strong> ${bill.pet_name || '未知'}</p>
            <p><strong>诊疗费:</strong> ¥${bill.fee}</p>
            <p><strong>药费:</strong> ¥${bill.medicine_fee}</p>
            <p class="total"><strong>总计:</strong> ¥${bill.total}</p>
            <p><small>生成时间: ${bill.created_at || new Date().toLocaleString()}</small></p>
        </div>
    `).join('');
}

function showBillModal() {
    document.getElementById('bill-form').reset();
    populateDiagnosisSelect('bill-diagnosis');
    document.getElementById('bill-details').innerHTML = '';
    showModal('bill-modal');
}

async function saveBill(event) {
    event.preventDefault();
    const diagnosisId = parseInt(document.getElementById('bill-diagnosis').value);
    
    const diagnoses = await apiRequest(`${API_BASE}/diagnoses`);
    const prescriptions = await apiRequest(`${API_BASE}/prescriptions`);
    const appointments = await apiRequest(`${API_BASE}/appointments`);
    const pets = await apiRequest(`${API_BASE}/pets`);

    const diagnosis = diagnoses.find(d => d.id === diagnosisId);
    const diagPrescriptions = prescriptions.filter(p => p.diagnosis_id === diagnosisId);
    const apt = appointments.find(a => a.id === diagnosis.appointment_id);
    const pet = pets.find(p => p.id === apt.pet_id);

    let medicineFee = 0;
    diagPrescriptions.forEach(p => {
        medicineFee += p.price * p.quantity;
    });

    const billData = {
        diagnosis_id: diagnosisId,
        pet_name: pet ? pet.name : '未知',
        fee: diagnosis.fee,
        medicine_fee: medicineFee,
        total: diagnosis.fee + medicineFee,
        created_at: new Date().toLocaleString()
    };

    await apiRequest(`${API_BASE}/bills`, {
        method: 'POST',
        body: JSON.stringify(billData)
    });

    closeModal('bill-modal');
    loadBills();
}

async function loadReminders() {
    const reminders = await apiRequest(`${API_BASE}/reminders`);
    const doctors = await apiRequest(`${API_BASE}/doctors`);
    const doctorMap = {};
    doctors.forEach(d => doctorMap[d.id] = d.name);

    const container = document.getElementById('reminders-list');
    container.innerHTML = reminders.map(reminder => {
        let cardClass = 'card';
        if (reminder.overdue) cardClass += ' overdue';
        else if (reminder.upcoming) cardClass += ' upcoming';

        const isFollowup = reminder.type === 'followup';
        
        return `
            <div class="${cardClass}">
                <h4>${isFollowup ? '📋 随访提醒' : '💉 疫苗提醒'}</h4>
                <p><strong>宠物:</strong> ${reminder.pet_name || '未知'}</p>
                ${isFollowup ? `<p><strong>医生:</strong> ${doctorMap[reminder.doctor_id] || '未知'}</p>` : ''}
                ${isFollowup ? `<p><strong>随访日期:</strong> ${reminder.date}` : `<p><strong>下次接种:</strong> ${reminder.next_date}`}</p>
                ${!isFollowup ? `<p><strong>疫苗类型:</strong> ${reminder.vaccine_type}</p>` : ''}
                ${isFollowup && reminder.notes ? `<p><strong>备注:</strong> ${reminder.notes}</p>` : ''}
                ${reminder.overdue ? '<p style="color: #e74c3c; font-weight: bold;">已逾期</p>' : ''}
                ${reminder.upcoming && !reminder.overdue ? '<p style="color: #f39c12; font-weight: bold;">即将到期</p>' : ''}
                <div class="card-actions">
                    <button class="btn btn-small btn-success" onclick="completeReminder('${reminder.type}', ${reminder.id})">已完成</button>
                </div>
            </div>
        `;
    }).join('');

    const badge = document.getElementById('reminder-badge');
    if (reminders.length > 0) {
        badge.textContent = reminders.length;
        badge.classList.remove('hidden');
    } else {
        badge.classList.add('hidden');
    }
}

function showFollowupModal() {
    document.getElementById('followup-form').reset();
    populatePetSelect('followup-pet');
    populateDoctorSelect('followup-doctor');
    showModal('followup-modal');
}

async function saveFollowup(event) {
    event.preventDefault();
    const followupData = {
        pet_id: parseInt(document.getElementById('followup-pet').value),
        doctor_id: parseInt(document.getElementById('followup-doctor').value),
        pet_name: document.querySelector(`#followup-pet option[value="${document.getElementById('followup-pet').value}"]`).textContent,
        date: document.getElementById('followup-date').value,
        notes: document.getElementById('followup-notes').value,
        status: 'pending'
    };

    await apiRequest(`${API_BASE}/followups`, {
        method: 'POST',
        body: JSON.stringify(followupData)
    });

    closeModal('followup-modal');
    loadReminders();
}

async function completeReminder(type, id) {
    if (type === 'followup') {
        await apiRequest(`${API_BASE}/followups/${id}`, {
            method: 'PUT',
            body: JSON.stringify({ status: 'completed' })
        });
    } else {
        await apiRequest(`${API_BASE}/vaccine-reminders/${id}`, {
            method: 'PUT',
            body: JSON.stringify({ status: 'completed' })
        });
    }
    loadReminders();
    loadDashboardStats();
}

async function loadDashboardStats() {
    const pets = await apiRequest(`${API_BASE}/pets`);
    const doctors = await apiRequest(`${API_BASE}/doctors`);
    const appointments = await apiRequest(`${API_BASE}/appointments`);
    const reminders = await apiRequest(`${API_BASE}/reminders`);

    const today = new Date().toISOString().split('T')[0];
    const todayAppointments = appointments.filter(a => a.date === today).length;

    document.getElementById('pets-count').textContent = pets.length;
    document.getElementById('doctors-count').textContent = doctors.length;
    document.getElementById('today-appointments').textContent = todayAppointments;
    document.getElementById('pending-reminders').textContent = reminders.length;
}

async function populateSelects() {
    await Promise.all([
        populateDoctorSelect('schedule-doctor'),
        populateDoctorSelect('appointment-doctor'),
        populateDoctorSelect('followup-doctor'),
        populatePetSelect('appointment-pet'),
        populatePetSelect('followup-pet'),
        populateAppointmentSelect('diagnosis-appointment'),
        loadMedicines()
    ]);
}

async function populateDoctorSelect(selectId) {
    const doctors = await apiRequest(`${API_BASE}/doctors`);
    const select = document.getElementById(selectId);
    if (select) {
        select.innerHTML = '<option value="">选择医生</option>' + 
            doctors.map(d => `<option value="${d.id}">${d.name} - ${d.specialty}</option>`).join('');
    }
}

async function populatePetSelect(selectId) {
    const pets = await apiRequest(`${API_BASE}/pets`);
    const select = document.getElementById(selectId);
    if (select) {
        select.innerHTML = '<option value="">选择宠物</option>' + 
            pets.map(p => `<option value="${p.id}">${p.name} (${p.breed})</option>`).join('');
    }
}

async function populateAppointmentSelect(selectId) {
    const appointments = await apiRequest(`${API_BASE}/appointments`);
    const pets = await apiRequest(`${API_BASE}/pets`);
    const petMap = {};
    pets.forEach(p => petMap[p.id] = p.name);

    const select = document.getElementById(selectId);
    if (select) {
        select.innerHTML = '<option value="">选择预约</option>' + 
            appointments.map(a => `<option value="${a.id}">${petMap[a.pet_id] || '未知'} - ${a.date} ${a.time}</option>`).join('');
    }
}

async function populateDiagnosisSelect(selectId) {
    const diagnoses = await apiRequest(`${API_BASE}/diagnoses`);
    const appointments = await apiRequest(`${API_BASE}/appointments`);
    const pets = await apiRequest(`${API_BASE}/pets`);
    
    const petMap = {};
    pets.forEach(p => petMap[p.id] = p.name);
    const aptMap = {};
    appointments.forEach(a => aptMap[a.id] = a.pet_id);

    const select = document.getElementById(selectId);
    if (select) {
        select.innerHTML = '<option value="">选择诊断记录</option>' + 
            diagnoses.map(d => `<option value="${d.id}">${petMap[aptMap[d.appointment_id]] || '未知'} - ¥${d.fee}</option>`).join('');
    }
}
