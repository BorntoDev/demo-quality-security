import 'package:flutter/services.dart';
import 'package:material_ui/material_ui.dart';
import 'package:provider/provider.dart';

import 'package:rms_mobile/core/network/api_exception.dart';
import 'package:rms_mobile/core/theme/app_tokens.dart';
import 'package:rms_mobile/core/widgets/state_views.dart';
import 'package:rms_mobile/features/requests/data/requests_repository.dart';
import 'package:rms_mobile/features/requests/domain/request_rules.dart';
import 'package:rms_mobile/features/requests/presentation/request_detail_screen.dart';

/// Create Request form.
/// - Validates on submit; the API is not called while the form is invalid
/// - Field-level errors from the validators, or from the API (400 response)
/// - The submit button is disabled while submitting (no double submit)
class CreateRequestScreen extends StatefulWidget {
  const CreateRequestScreen({super.key});

  @override
  State<CreateRequestScreen> createState() => _CreateRequestScreenState();
}

class _CreateRequestScreenState extends State<CreateRequestScreen> {
  final _formKey = GlobalKey<FormState>();
  final _titleController = TextEditingController();
  final _descriptionController = TextEditingController();
  AutovalidateMode _autovalidateMode = AutovalidateMode.disabled;
  bool _isSubmitting = false;
  String? _error;
  Map<String, String> _serverErrors = const {};

  @override
  void dispose() {
    _titleController.dispose();
    _descriptionController.dispose();
    super.dispose();
  }

  Future<void> _submit() async {
    if (_isSubmitting) return;
    setState(() => _serverErrors = const {});
    if (!_formKey.currentState!.validate()) {
      // After the first failed submit, re-validate while the user types
      setState(() => _autovalidateMode = AutovalidateMode.onUserInteraction);
      return;
    }

    setState(() {
      _isSubmitting = true;
      _error = null;
    });
    try {
      final created = await context.read<RequestsRepository>().create(
        title: _titleController.text,
        description: _descriptionController.text,
      );
      if (!mounted) return;
      await Navigator.of(context).pushReplacement(
        MaterialPageRoute<void>(
          builder: (_) => RequestDetailScreen(requestId: created.id, justCreated: true),
        ),
      );
    } on ApiException catch (error) {
      if (!mounted) return;
      setState(() {
        _isSubmitting = false;
        _serverErrors = error.fieldErrors;
        _error = error.fieldErrors.isNotEmpty
            ? 'Please fix the highlighted fields and try again.'
            : error.message;
      });
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('New request')),
      body: SafeArea(
        child: Form(
          key: _formKey,
          autovalidateMode: _autovalidateMode,
          child: ListView(
            padding: const EdgeInsets.all(AppSpacing.lg),
            children: [
              const Text(
                'Describe what you need. Both fields are required.',
                style: TextStyle(color: AppColors.inkMuted),
              ),
              const SizedBox(height: AppSpacing.xl),
              if (_error != null) ...[
                MessageBanner.error(_error!),
                const SizedBox(height: AppSpacing.lg),
              ],
              TextFormField(
                controller: _titleController,
                enabled: !_isSubmitting,
                decoration: const InputDecoration(
                  labelText: 'Title',
                  hintText: 'e.g. New laptop for development',
                ),
                maxLength: RequestLimits.titleMaxLength,
                maxLengthEnforcement: MaxLengthEnforcement.none,
                textInputAction: TextInputAction.next,
                validator: validateTitle,
                forceErrorText: _serverErrors['title'],
              ),
              const SizedBox(height: AppSpacing.md),
              TextFormField(
                controller: _descriptionController,
                enabled: !_isSubmitting,
                decoration: const InputDecoration(
                  labelText: 'Description',
                  hintText: 'What do you need, and why?',
                  alignLabelWithHint: true,
                ),
                minLines: 5,
                maxLines: 10,
                maxLength: RequestLimits.descriptionMaxLength,
                maxLengthEnforcement: MaxLengthEnforcement.none,
                validator: validateDescription,
                forceErrorText: _serverErrors['description'],
              ),
              const SizedBox(height: AppSpacing.xl),
              FilledButton.icon(
                // 👉 ลองทำ (Case 6): เปลี่ยนเป็น onPressed: _submit → create_request_screen_api_test.dart Fail → แก้คืน
                onPressed: _isSubmitting ? null : _submit,
                icon: _isSubmitting
                    ? const SizedBox.square(
                        dimension: 18,
                        child: CircularProgressIndicator(strokeWidth: 2, color: Colors.white),
                      )
                    : const Icon(Icons.send_outlined),
                label: Text(_isSubmitting ? 'Submitting…' : 'Submit request'),
              ),
            ],
          ),
        ),
      ),
    );
  }
}
