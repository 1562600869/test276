#!/usr/bin/env python3
import json
import http.server
import socketserver
import urllib.parse
import os
import datetime
from datetime import datetime, timedelta

DATA_FILE = 'data.json'
PORT = 8080

def load_data():
    if os.path.exists(DATA_FILE):
        with open(DATA_FILE, 'r', encoding='utf-8') as f:
            return json.load(f)
    return {
        'pets': [],
        'owners': [],
        'doctors': [],
        'schedules': [],
        'appointments': [],
        'diagnoses': [],
        'prescriptions': [],
        'medicines': [],
        'bills': [],
        'followups': [],
        'vaccine_reminders': []
    }

def save_data(data):
    with open(DATA_FILE, 'w', encoding='utf-8') as f:
        json.dump(data, f, ensure_ascii=False, indent=2)

def generate_id():
    return int(datetime.now().timestamp() * 1000000)

class PetHospitalHandler(http.server.SimpleHTTPRequestHandler):
    def do_GET(self):
        parsed_path = urllib.parse.urlparse(self.path)
        path = parsed_path.path
        
        if path == '/' or path == '':
            self.serve_file('index.html', 'text/html')
        elif path == '/index.html':
            self.serve_file('index.html', 'text/html')
        elif path == '/style.css':
            self.serve_file('style.css', 'text/css')
        elif path == '/app.js':
            self.serve_file('app.js', 'application/javascript')
        elif path.startswith('/api/'):
            self.handle_api_get(path, parsed_path)
        else:
            self.send_error(404)

    def do_POST(self):
        parsed_path = urllib.parse.urlparse(self.path)
        path = parsed_path.path
        
        if path.startswith('/api/'):
            self.handle_api_post(path)
        else:
            self.send_error(404)

    def do_PUT(self):
        parsed_path = urllib.parse.urlparse(self.path)
        path = parsed_path.path
        
        if path.startswith('/api/'):
            self.handle_api_put(path)
        else:
            self.send_error(404)

    def do_DELETE(self):
        parsed_path = urllib.parse.urlparse(self.path)
        path = parsed_path.path
        
        if path.startswith('/api/'):
            self.handle_api_delete(path)
        else:
            self.send_error(404)

    def serve_file(self, filename, content_type):
        if os.path.exists(filename):
            with open(filename, 'rb') as f:
                content = f.read()
            self.send_response(200)
            self.send_header('Content-type', content_type)
            self.send_header('Content-length', len(content))
            self.end_headers()
            self.wfile.write(content)
        else:
            self.send_error(404)

    def send_json_response(self, data, status=200):
        response = json.dumps(data, ensure_ascii=False).encode('utf-8')
        self.send_response(status)
        self.send_header('Content-type', 'application/json; charset=utf-8')
        self.send_header('Content-length', len(response))
        self.send_header('Access-Control-Allow-Origin', '*')
        self.end_headers()
        self.wfile.write(response)

    def get_request_body(self):
        content_length = int(self.headers.get('Content-Length', 0))
        return json.loads(self.rfile.read(content_length).decode('utf-8'))

    def handle_api_get(self, path, parsed_path):
        data = load_data()
        query = urllib.parse.parse_qs(parsed_path.query)
        
        if path == '/api/pets':
            self.send_json_response(data['pets'])
        elif path == '/api/owners':
            self.send_json_response(data['owners'])
        elif path == '/api/doctors':
            self.send_json_response(data['doctors'])
        elif path == '/api/schedules':
            self.send_json_response(data['schedules'])
        elif path == '/api/appointments':
            self.send_json_response(data['appointments'])
        elif path == '/api/diagnoses':
            self.send_json_response(data['diagnoses'])
        elif path == '/api/prescriptions':
            self.send_json_response(data['prescriptions'])
        elif path == '/api/medicines':
            self.send_json_response(data['medicines'])
        elif path == '/api/bills':
            self.send_json_response(data['bills'])
        elif path == '/api/followups':
            self.send_json_response(data['followups'])
        elif path == '/api/vaccine-reminders':
            self.send_json_response(data['vaccine_reminders'])
        elif path == '/api/available-slots':
            doctor_id = int(query.get('doctor_id', [0])[0])
            date = query.get('date', [''])[0]
            slots = self.get_available_slots(data, doctor_id, date)
            self.send_json_response(slots)
        elif path == '/api/reminders':
            reminders = self.get_all_reminders(data)
            self.send_json_response(reminders)
        else:
            self.send_json_response({'error': 'Not found'}, 404)

    def handle_api_post(self, path):
        data = load_data()
        body = self.get_request_body()
        
        if path == '/api/pets':
            pet = {'id': generate_id(), **body}
            data['pets'].append(pet)
            if 'vaccines' in body and body['vaccines']:
                self.update_vaccine_reminders(data, pet)
            save_data(data)
            self.send_json_response(pet)
        elif path == '/api/owners':
            owner = {'id': generate_id(), **body}
            data['owners'].append(owner)
            save_data(data)
            self.send_json_response(owner)
        elif path == '/api/doctors':
            doctor = {'id': generate_id(), **body}
            data['doctors'].append(doctor)
            save_data(data)
            self.send_json_response(doctor)
        elif path == '/api/schedules':
            schedule = {'id': generate_id(), **body}
            data['schedules'].append(schedule)
            save_data(data)
            self.send_json_response(schedule)
        elif path == '/api/appointments':
            appointment = {'id': generate_id(), 'status': 'confirmed', **body}
            data['appointments'].append(appointment)
            save_data(data)
            self.send_json_response(appointment)
        elif path == '/api/diagnoses':
            diagnosis = {'id': generate_id(), **body}
            data['diagnoses'].append(diagnosis)
            save_data(data)
            self.send_json_response(diagnosis)
        elif path == '/api/prescriptions':
            prescription = {'id': generate_id(), **body}
            data['prescriptions'].append(prescription)
            save_data(data)
            self.send_json_response(prescription)
        elif path == '/api/medicines':
            medicine = {'id': generate_id(), **body}
            data['medicines'].append(medicine)
            save_data(data)
            self.send_json_response(medicine)
        elif path == '/api/bills':
            bill = {'id': generate_id(), **body}
            data['bills'].append(bill)
            save_data(data)
            self.send_json_response(bill)
        elif path == '/api/followups':
            followup = {'id': generate_id(), **body, 'status': 'pending'}
            data['followups'].append(followup)
            save_data(data)
            self.send_json_response(followup)
        else:
            self.send_json_response({'error': 'Not found'}, 404)

    def handle_api_put(self, path):
        data = load_data()
        body = self.get_request_body()
        
        if path.startswith('/api/pets/'):
            pet_id = int(path.split('/')[-1])
            for i, pet in enumerate(data['pets']):
                if pet['id'] == pet_id:
                    data['pets'][i].update(body)
                    if 'vaccines' in body and body['vaccines']:
                        self.update_vaccine_reminders(data, data['pets'][i])
                    save_data(data)
                    self.send_json_response(data['pets'][i])
                    return
            self.send_json_response({'error': 'Not found'}, 404)
        elif path.startswith('/api/followups/'):
            followup_id = int(path.split('/')[-1])
            for i, followup in enumerate(data['followups']):
                if followup['id'] == followup_id:
                    data['followups'][i].update(body)
                    save_data(data)
                    self.send_json_response(data['followups'][i])
                    return
            self.send_json_response({'error': 'Not found'}, 404)
        elif path.startswith('/api/vaccine-reminders/'):
            reminder_id = int(path.split('/')[-1])
            for i, reminder in enumerate(data['vaccine_reminders']):
                if reminder['id'] == reminder_id:
                    data['vaccine_reminders'][i].update(body)
                    save_data(data)
                    self.send_json_response(data['vaccine_reminders'][i])
                    return
            self.send_json_response({'error': 'Not found'}, 404)
        else:
            self.send_json_response({'error': 'Not found'}, 404)

    def handle_api_delete(self, path):
        data = load_data()
        
        if path.startswith('/api/pets/'):
            pet_id = int(path.split('/')[-1])
            data['pets'] = [p for p in data['pets'] if p['id'] != pet_id]
            save_data(data)
            self.send_json_response({'success': True})
        elif path.startswith('/api/doctors/'):
            doctor_id = int(path.split('/')[-1])
            data['doctors'] = [d for d in data['doctors'] if d['id'] != doctor_id]
            save_data(data)
            self.send_json_response({'success': True})
        elif path.startswith('/api/appointments/'):
            appointment_id = int(path.split('/')[-1])
            data['appointments'] = [a for a in data['appointments'] if a['id'] != appointment_id]
            save_data(data)
            self.send_json_response({'success': True})
        else:
            self.send_json_response({'error': 'Not found'}, 404)

    def get_available_slots(self, data, doctor_id, date):
        if not doctor_id or not date:
            return []
        
        try:
            dt = datetime.strptime(date, '%Y-%m-%d')
            weekday = dt.weekday()
            day_names = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']
            day_name = day_names[weekday]
        except:
            return []
        
        doctor_schedules = [s for s in data['schedules'] if s['doctor_id'] == doctor_id and s['day'] == day_name]
        
        all_slots = []
        for schedule in doctor_schedules:
            start_time = datetime.strptime(schedule['start_time'], '%H:%M')
            end_time = datetime.strptime(schedule['end_time'], '%H:%M')
            current = start_time
            while current < end_time:
                slot_time = current.strftime('%H:%M')
                all_slots.append(slot_time)
                current += timedelta(minutes=30)
        
        booked_slots = [a['time'] for a in data['appointments'] 
                      if a['doctor_id'] == doctor_id and a['date'] == date and a.get('status') == 'confirmed']
        
        return [slot for slot in all_slots if slot not in booked_slots]

    def update_vaccine_reminders(self, data, pet):
        data['vaccine_reminders'] = [r for r in data['vaccine_reminders'] if r['pet_id'] != pet['id']]
        
        for vaccine in pet.get('vaccines', []):
            try:
                last_date = datetime.strptime(vaccine['date'], '%Y-%m-%d')
                next_date = last_date + timedelta(days=365)
                reminder = {
                    'id': generate_id(),
                    'pet_id': pet['id'],
                    'pet_name': pet['name'],
                    'vaccine_type': vaccine['type'],
                    'last_date': vaccine['date'],
                    'next_date': next_date.strftime('%Y-%m-%d'),
                    'status': 'pending'
                }
                data['vaccine_reminders'].append(reminder)
            except:
                continue

    def get_all_reminders(self, data):
        today = datetime.now().date()
        reminders = []
        
        for followup in data['followups']:
            try:
                followup_date = datetime.strptime(followup['date'], '%Y-%m-%d').date()
                followup['type'] = 'followup'
                if followup_date <= today and followup['status'] == 'pending':
                    followup['overdue'] = followup_date < today
                    reminders.append(followup)
                elif (followup_date - today).days <= 7:
                    followup['upcoming'] = True
                    reminders.append(followup)
            except:
                continue
        
        for reminder in data['vaccine_reminders']:
            try:
                next_date = datetime.strptime(reminder['next_date'], '%Y-%m-%d').date()
                reminder['type'] = 'vaccine'
                if next_date <= today and reminder['status'] == 'pending':
                    reminder['overdue'] = next_date < today
                    reminders.append(reminder)
                elif (next_date - today).days <= 7:
                    reminder['upcoming'] = True
                    reminders.append(reminder)
            except:
                continue
        
        return reminders

    def end_headers(self):
        self.send_header('Access-Control-Allow-Origin', '*')
        self.send_header('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS')
        self.send_header('Access-Control-Allow-Headers', 'Content-Type')
        super().end_headers()

    def do_OPTIONS(self):
        self.send_response(200)
        self.end_headers()

if __name__ == '__main__':
    with socketserver.TCPServer(("", PORT), PetHospitalHandler) as httpd:
        print(f"Server running at http://localhost:{PORT}")
        httpd.serve_forever()
