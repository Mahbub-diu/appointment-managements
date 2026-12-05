<?php

spl_autoload_register(function ($class) {
    $paths = [
        __DIR__ . '/../app/core/',
        __DIR__ . '/../app/models/',
        __DIR__ . '/../app/controllers/'
    ];
    foreach ($paths as $path) {
        $file = $path . $class . '.php';
        if (file_exists($file)) {
            require_once $file;
            return;
        }
    }
});

require_once __DIR__ . '/../config/config.php';
require_once __DIR__ . '/../app/core/Router.php';
require_once __DIR__ . '/../app/core/Database.php';


$router = new Router();

// Patient-facing routes
$router->get('/', 'DoctorController@index');
$router->get('/doctor/{slug}', 'DoctorController@profile');

$router->get('/appointments/book', 'AppointmentController@bookForm');   // show booking form
$router->get('/appointments/bookedTimesApi', 'AppointmentController@bookedTimesApi');
$router->post('/appointments/store', 'AppointmentController@store');   // handle booking submission

// Auth routes
$router->get('/login', 'AuthController@login');
$router->post('/login', 'AuthController@authenticate');
$router->post('/logout', 'AuthController@logout');


// Admin routes
$router->get('/admin/dashboard', 'AdminController@index');
$router->get('/admin/doctors', 'DoctorController@list');
$router->post('/admin/doctors/add', 'DoctorController@add');
$router->post('/admin/doctors/edit', 'DoctorController@edit');

$router->get('/admin/appointments', 'AppointmentController@list');
$router->post('/admin/appointments/approve', 'AppointmentController@approve');
$router->post('/admin/appointments/delete', 'AppointmentController@delete');

$router->get('/admin/appointments/createForm', 'AppointmentController@createForm');
$router->post('/admin/appointments/store', 'AppointmentController@store');

$router->get('/admin/appointments/editForm', 'AppointmentController@editForm');
$router->post('/admin/appointments/update', 'AppointmentController@update');


// Patient booking action (legacy book method if you still need it)
$router->post('/appointments/book', 'AppointmentController@book');

$router->get('/dashboard/doctor/appointments', 'DoctorController@appointments');


$router->dispatch();
