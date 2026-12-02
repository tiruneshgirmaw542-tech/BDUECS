import mongoose from 'mongoose';

const permissionSchema = new mongoose.Schema({
  view: { type: Boolean, default: false },
  add: { type: Boolean, default: false },
  create: { type: Boolean, default: false },
  edit: { type: Boolean, default: false },
  delete: { type: Boolean, default: false },
  approve: { type: Boolean, default: false },
  reject: { type: Boolean, default: false },
  export: { type: Boolean, default: false },
}, { _id: false });

const rolePermissionSchema = new mongoose.Schema({
  roleName: { type: String, required: true, unique: true },
  roleCode: { type: String, default: '' },
  description: { type: String, default: '' },
  department: { type: String, default: '' },
  usersCount: { type: Number, default: 0 },
  status: { type: String, enum: ['Active', 'Inactive'], default: 'Active' },
  permissions: { type: Map, of: permissionSchema, default: {} },
}, { timestamps: true });

const RolePermission = mongoose.model('RolePermission', rolePermissionSchema);

export default RolePermission;
