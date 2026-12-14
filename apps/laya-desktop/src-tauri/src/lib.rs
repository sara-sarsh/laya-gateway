mod config;
mod gateway;
mod supervisor;
mod traffic;

use config::{load_config, GatewayConfig};
use std::time::Duration;
use supervisor::{BackendManager, BackendState, BackendStatus};
use traffic::TrafficSnapshot;
use tauri::image::Image;
use tauri::menu::{Menu, MenuItem, PredefinedMenuItem};
use tauri::tray::{MouseButton, TrayIconBuilder, TrayIconEvent};
use tauri::{AppHandle, Manager, State, WindowEvent};

struct AppState {
    manager: BackendManager,
}

#[tauri::command]
async fn get_config(state: State<'_, AppState>) -> Result<GatewayConfig, String> {
    Ok(state.manager.get_config().await)
}

#[tauri::command]
async fn save_config(state: State<'_, AppState>, config: GatewayConfig) -> Result<(), String> {
    state.manager.save_and_update_config(config).await
}

#[tauri::command]
async fn get_status(state: State<'_, AppState>) -> Result<BackendStatus, String> {
    Ok(state.manager.status().await)
}

#[tauri::command]
async fn toggle_backend(
    app: AppHandle,
    state: State<'_, AppState>,
) -> Result<BackendStatus, String> {
    let st = state.manager.toggle().await?;
    sync_tray_ui(&app, &st);
    Ok(st)
}

#[tauri::command]
async fn restart_backend(
    app: AppHandle,
    state: State<'_, AppState>,
) -> Result<BackendStatus, String> {
    let st = state.manager.restart().await?;
    sync_tray_ui(&app, &st);
    Ok(st)
}

#[tauri::command]
async fn get_logs(state: State<'_, AppState>) -> Result<Vec<String>, String> {
    Ok(state.manager.get_logs().await)
}

#[tauri::command]
async fn clear_logs(state: State<'_, AppState>) -> Result<(), String> {
    state.manager.clear_logs().await;
    Ok(())
}

#[tauri::command]
async fn get_traffic(state: State<'_, AppState>) -> Result<TrafficSnapshot, String> {
    Ok(state.manager.traffic().snapshot())
}

#[tauri::command]
async fn clear_traffic(state: State<'_, AppState>) -> Result<(), String> {
    state.manager.traffic().clear();
    Ok(())
}

fn build_status_dot_icon(state: BackendState) -> Image<'static> {
    let size = 32usize;
    let mut rgba = vec![0u8; size * size * 4];
    let (r, g, b) = match state {
        BackendState::Running => (34, 197, 94),
        BackendState::Starting => (245, 158, 11),
        BackendState::Error => (239, 68, 68),
        BackendState::Stopped => (148, 163, 184),
    };

    let center = (size as f32) / 2.0 - 0.5;
    let outer_r = 11.5_f32;
    let inner_r = 8.5_f32;

    for y in 0..size {
        for x in 0..size {
            let dx = x as f32 - center;
            let dy = y as f32 - center;
            let dist = (dx * dx + dy * dy).sqrt();
            let idx = (y * size + x) * 4;
            if dist <= inner_r {
                rgba[idx] = r;
                rgba[idx + 1] = g;
                rgba[idx + 2] = b;
                rgba[idx + 3] = 255;
            } else if dist <= outer_r {
                rgba[idx] = 248;
                rgba[idx + 1] = 250;
                rgba[idx + 2] = 252;
                rgba[idx + 3] = 235;
            }
        }
    }
    Image::new_owned(rgba, size as u32, size as u32)
}

struct TrayMenuHandles {
    status_item: MenuItem<tauri::Wry>,
    toggle_item: MenuItem<tauri::Wry>,
}

fn sync_tray_ui(app: &AppHandle, status: &BackendStatus) {
    if let Some(tray) = app.tray_by_id("main-tray") {
        let _ = tray.set_icon(Some(build_status_dot_icon(status.state)));
        let label = match status.state {
            BackendState::Running => format!("Laya Gateway: Running (:{})", status.gateway_port),
            BackendState::Starting => "Laya Gateway: Starting...".to_string(),
            BackendState::Error => "Laya Gateway: Error".to_string(),
            BackendState::Stopped => format!("Laya Gateway: Stopped (GW :{})", status.gateway_port),
        };
        let _ = tray.set_tooltip(Some(&label));
    }

    if let Some(handles) = app.try_state::<TrayMenuHandles>() {
        let (status_text, toggle_text) = match status.state {
            BackendState::Running => (
                format!("Status: Running (:{})", status.gateway_port),
                "Turn OFF Backend",
            ),
            BackendState::Starting => ("Status: Starting...".to_string(), "Stop Backend"),
            BackendState::Error => ("Status: Error".to_string(), "Turn ON Backend"),
            BackendState::Stopped => (
                format!("Status: Stopped (GW :{})", status.gateway_port),
                "Turn ON Backend",
            ),
        };
        let _ = handles.status_item.set_text(status_text);
        let _ = handles.toggle_item.set_text(toggle_text);
    }
}

fn show_main_window(app: &AppHandle) {
    if let Some(win) = app.get_webview_window("main") {
        let _ = win.show();
        let _ = win.unminimize();
        let _ = win.set_focus();
    }
}

pub fn run() {
    let initial_cfg = load_config();
    let manager = BackendManager::new(initial_cfg);

    let manager_for_setup = manager.clone();
    let manager_for_exit = manager.clone();

    let app = tauri::Builder::default()
        .manage(AppState {
            manager: manager.clone(),
        })
        .invoke_handler(tauri::generate_handler![
            get_config,
            save_config,
            get_status,
            toggle_backend,
            restart_backend,
            get_logs,
            clear_logs,
            get_traffic,
            clear_traffic,
        ])
        .setup(move |app| {
            let status_item = MenuItem::with_id(
                app,
                "status",
                "Status: Stopped",
                false,
                None::<&str>,
            )?;
            let toggle_item = MenuItem::with_id(
                app,
                "toggle",
                "Turn ON Backend",
                true,
                None::<&str>,
            )?;
            let open_item = MenuItem::with_id(
                app,
                "open",
                "Open Control Panel",
                true,
                None::<&str>,
            )?;
            let quit_item = MenuItem::with_id(app, "quit", "Quit Laya Gateway", true, None::<&str>)?;
            let sep1 = PredefinedMenuItem::separator(app)?;
            let sep2 = PredefinedMenuItem::separator(app)?;

            let menu = Menu::with_items(
                app,
                &[&status_item, &sep1, &toggle_item, &open_item, &sep2, &quit_item],
            )?;

            app.manage(TrayMenuHandles {
                status_item,
                toggle_item,
            });

            let mgr_menu = manager_for_setup.clone();
            let _tray = TrayIconBuilder::with_id("main-tray")
                .icon(build_status_dot_icon(BackendState::Stopped))
                .menu(&menu)
                .show_menu_on_left_click(true)
                .on_tray_icon_event(|tray, event| {
                    if let TrayIconEvent::DoubleClick {
                        button: MouseButton::Left,
                        ..
                    } = event
                    {
                        show_main_window(tray.app_handle());
                    }
                })
                .on_menu_event(move |app_handle, event| match event.id.as_ref() {
                    "toggle" => {
                        let app_clone = app_handle.clone();
                        let mgr_clone = mgr_menu.clone();
                        tauri::async_runtime::spawn(async move {
                            if let Ok(st) = mgr_clone.toggle().await {
                                sync_tray_ui(&app_clone, &st);
                            }
                        });
                    }
                    "open" => show_main_window(app_handle),
                    "quit" => {
                        let mgr_clone = mgr_menu.clone();
                        let app_clone = app_handle.clone();
                        tauri::async_runtime::spawn(async move {
                            let _ = mgr_clone.stop().await;
                            app_clone.exit(0);
                        });
                    }
                    _ => {}
                })
                .build(app)?;

            // Start the Rust Axum HTTP Gateway on configured port
            let mgr_gateway = manager_for_setup.clone();
            tauri::async_runtime::spawn(async move {
                if let Err(err) = gateway::start_gateway_server(mgr_gateway.clone()).await {
                    mgr_gateway.push_log(format!("[gateway:fatal] {err}")).await;
                }
            });

            // Periodically sync Tray UI status dot & menu labels
            let app_handle = app.handle().clone();
            let mgr_poll = manager_for_setup.clone();
            tauri::async_runtime::spawn(async move {
                loop {
                    let st = mgr_poll.status().await;
                    sync_tray_ui(&app_handle, &st);
                    tokio::time::sleep(Duration::from_secs(2)).await;
                }
            });

            Ok(())
        })
        .on_window_event(|window, event| {
            if let WindowEvent::CloseRequested { api, .. } = event {
                let _ = window.hide();
                api.prevent_close();
            }
        })
        .build(tauri::generate_context!())
        .expect("error while building Laya Gateway application");

    app.run(move |_app_handle, event| {
        if let tauri::RunEvent::Exit = event {
            let mgr = manager_for_exit.clone();
            tauri::async_runtime::block_on(async move {
                let _ = mgr.stop().await;
            });
        }
    });
}
